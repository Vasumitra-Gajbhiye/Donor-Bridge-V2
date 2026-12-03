"""Greedy variants vs the ILP optimum (opt values reused from results/quality.json)."""
import os, sys, json, statistics, time
HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)
import exp_common as E
from bench_quality import improve_by_dropping_one

def greedy_fewest_clashes_tiebreak(rings, p):
    # count, for every ring, how many other rings share a family with it
    rings_of_family = {}
    for ring in rings:
        for family in ring:
            rings_of_family.setdefault(family, []).append(ring)
    clashes = {}
    for ring in rings:
        others = set()
        for family in ring:
            for other in rings_of_family[family]:
                if other != ring:
                    others.add(other)
        clashes[ring] = len(others)
    def clash_count(ring): return clashes[ring]
    def value_of_ring(ring): return E.ring_value(ring, p)
    # Two stable sorts: first by fewest clashes, then by value (biggest first).
    # Because sorted() is stable, rings with the same value stay in fewest-clashes order.
    by_clashes = sorted(rings, key=clash_count)
    best_first = sorted(by_clashes, key=value_of_ring, reverse=True)
    plan, used = [], set()
    for ring in best_first:
        if not any(f in used for f in ring):
            plan.append(ring); used.update(ring)
    return plan

def greedy_value_per_clash(rings, p):
    # sort by value / (1 + clashes)
    rings_of_family = {}
    for ring in rings:
        for family in ring:
            rings_of_family.setdefault(family, []).append(ring)
    score = {}
    for ring in rings:
        others = set()
        for family in ring:
            for other in rings_of_family[family]:
                if other != ring: others.add(other)
        score[ring] = E.ring_value(ring, p) / (1 + len(others))
    plan, used = [], set()
    for ring in sorted(rings, key=lambda r: score[r], reverse=True):
        if not any(f in used for f in ring):
            plan.append(ring); used.update(ring)
    return plan

q = json.load(open(os.path.join(HERE, "results", "quality.json")))["rows"]
opt = {(r["n"], r["seed"], r["p"]): r["opt"] for r in q}
print("n   p    | team greedy: opt% mean% worst% | tie-break fewest clashes: opt% mean% worst% | value/(1+clashes): opt% mean% worst% | tie-break + drop-one LS: opt% mean% worst%")
for n, seeds in ((20, range(200)), (50, range(100)), (100, range(50))):
    for p in (1.0, 0.8, 0.6):
        res = {"g0": [], "g1": [], "g2": [], "g3": []}
        for seed in seeds:
            o = opt[(n, seed, p)]
            if o == 0: continue
            rings = E.find_rings(E.make_pool(n, seed), 3)
            g0 = E.plan_value(E.GreedySolver().solve(rings, p), p)
            p1 = greedy_fewest_clashes_tiebreak(rings, p)
            g1 = E.plan_value(p1, p)
            g2 = E.plan_value(greedy_value_per_clash(rings, p), p)
            g3 = E.plan_value(improve_by_dropping_one(p1, rings, p)[0], p)
            for k, v in (("g0", g0), ("g1", g1), ("g2", g2), ("g3", g3)):
                res[k].append((o - v) / o * 100)
        cells = []
        for k in ("g0", "g1", "g2", "g3"):
            xs = res[k]
            cells.append(f"{sum(1 for x in xs if x < 1e-7) / len(xs) * 100:5.1f} {statistics.mean(xs):6.2f} {max(xs):6.2f}")
        print(f"{n:3d} {p:.1f} | " + " | ".join(cells))
