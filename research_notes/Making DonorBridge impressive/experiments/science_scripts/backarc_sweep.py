"""Scratch experiment: how does back-arc (internal recourse) valuation move p*? Does not modify the repo."""
import sys, itertools
sys.path.insert(0, "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap")
import pulp
from pool import make_pool
from rings import find_rings

def count_back_arcs(ring, arrows):
    if len(ring) != 3:
        return 0
    a, b, c = ring
    n = 0
    for (x, y) in [(b, a), (c, b), (a, c)]:
        if (x, y) in arrows:
            n += 1
    return n

def value_no_recourse(ring, p):
    k = len(ring)
    return k * p ** k

E3_CACHE = {}
def e3_full_triangle(p):
    if p in E3_CACHE:
        return E3_CACHE[p]
    arcs = ["AB", "BC", "CA", "BA", "CB", "AC"]
    cycles = [(3, ["AB", "BC", "CA"]), (3, ["AC", "CB", "BA"]), (2, ["AB", "BA"]), (2, ["BC", "CB"]), (2, ["CA", "AC"])]
    total = 0.0
    for outcome in itertools.product([True, False], repeat=6):
        ok = dict(zip(arcs, outcome))
        prob = 1.0
        for a in arcs:
            prob *= p if ok[a] else 1 - p
        best = 0
        for size, need in cycles:
            if all(ok[x] for x in need):
                best = max(best, size)
        total += prob * best
    E3_CACHE[p] = total
    return total

def value_internal_recourse(ring, p, arrows):
    if len(ring) == 2:
        return 2 * p ** 2
    n = count_back_arcs(ring, arrows)
    if n == 0:
        return 3 * p ** 3
    if n == 1:
        return 3 * p ** 3 + 2 * p ** 2 - 2 * p ** 4
    if n == 2:
        return 3 * p ** 3 + 4 * p ** 2 - 6 * p ** 4 + 2 * p ** 5
    return e3_full_triangle(p)

def solve(rings, weights):
    if not rings:
        return []
    prob = pulp.LpProblem("x", pulp.LpMaximize)
    xs = [pulp.LpVariable(f"r{k}", cat="Binary") for k in range(len(rings))]
    prob += pulp.lpSum(weights[k] * xs[k] for k in range(len(rings)))
    by_fam = {}
    for k, r in enumerate(rings):
        for f in r:
            by_fam.setdefault(f, []).append(xs[k])
    for f in by_fam:
        prob += pulp.lpSum(by_fam[f]) <= 1
    prob.solve(pulp.HiGHS(msg=False))
    return [rings[k] for k in range(len(rings)) if xs[k].value() > 0.5]

if __name__ == "__main__":
    P_VALUES = [1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65, 0.6, 0.5]
    N_POOLS = int(sys.argv[1]) if len(sys.argv) > 1 else 20
    N_FAM = 100
    tot = {p: [0.0, 0.0, 0.0, 0.0] for p in P_VALUES}
    backarc_stats = [0, 0, 0, 0]
    for seed in range(N_POOLS):
        pool = make_pool(N_FAM, seed)
        rings = find_rings(pool, 3)
        two = [r for r in rings if len(r) == 2]
        for r in rings:
            if len(r) == 3:
                backarc_stats[count_back_arcs(r, pool.arrows)] += 1
        for p in P_VALUES:
            w2 = [value_no_recourse(r, p) for r in two]
            plan2 = solve(two, w2)
            v2 = sum(value_no_recourse(r, p) for r in plan2)
            w3 = [value_no_recourse(r, p) for r in rings]
            plan3 = solve(rings, w3)
            v3 = sum(value_no_recourse(r, p) for r in plan3)
            # world with internal recourse: plan3 evaluated with recourse, and recourse-aware plan
            v3_eval_rec = sum(value_internal_recourse(r, p, pool.arrows) for r in plan3)
            w3r = [value_internal_recourse(r, p, pool.arrows) for r in rings]
            plan3r = solve(rings, w3r)
            v3r = sum(value_internal_recourse(r, p, pool.arrows) for r in plan3r)
            tot[p][0] += v2; tot[p][1] += v3; tot[p][2] += v3_eval_rec; tot[p][3] += v3r
    print("3-cycles by number of back-arcs (0,1,2,3):", backarc_stats)
    print("   p   2way   3way_noRec  gain%   3way_oldplan_withRec gain%   3way_recAware gain%")
    for p in P_VALUES:
        v2, v3, v3e, v3r = [x / N_POOLS for x in tot[p]]
        print(f"{p:4.2f} {v2:6.2f} {v3:8.2f} {100*(v3-v2)/v2:6.1f}% {v3e:8.2f} {100*(v3e-v2)/v2:6.1f}% {v3r:8.2f} {100*(v3r-v2)/v2:6.1f}%")
