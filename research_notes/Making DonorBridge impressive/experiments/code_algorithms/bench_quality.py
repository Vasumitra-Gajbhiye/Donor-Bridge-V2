"""Greedy optimality gap, greedy + local search, brute-force verifier, plan property checks,
and the LP-relaxation upper bound (an optimality certificate for the ILP).

Run from the repo root:
  uv run python <this file>
"""

import json
import os
import sys
import time
from itertools import combinations

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import pulp  # noqa: E402

import exp_common as E  # noqa: E402

OUT = os.path.join(HERE, "results", "quality.json")
P_VALUES = [1.0, 0.9, 0.8, 0.7, 0.6]
PLAN = {10: range(0, 200), 20: range(0, 200), 50: range(0, 100), 100: range(0, 50)}


# ------------------------------------------------------------------ local search (readable version)
def families_in(plan):
    used = set()
    for ring in plan:
        for family in ring:
            used.add(family)
    return used


def greedy_refill(plan, rings_best_first, banned_ring):
    """Add every ring (best first) that does not clash with the plan, never the banned ring."""
    new_plan = list(plan)
    used = families_in(new_plan)
    for ring in rings_best_first:
        if ring == banned_ring:
            continue
        clashes = False
        for family in ring:
            if family in used:
                clashes = True
                break
        if not clashes:
            new_plan.append(ring)
            for family in ring:
                used.add(family)
    return new_plan


def improve_by_dropping_one(plan, rings, p):
    """Local search: try dropping each ring and refilling greedily; keep any change that helps."""
    def value_of_ring(ring):
        return E.ring_value(ring, p)
    rings_best_first = sorted(rings, key=value_of_ring, reverse=True)
    current = list(plan)
    rounds = 0
    improved = True
    while improved:
        improved = False
        rounds += 1
        for ring_to_drop in current:
            trial = []
            for ring in current:
                if ring != ring_to_drop:
                    trial.append(ring)
            trial = greedy_refill(trial, rings_best_first, ring_to_drop)
            if E.plan_value(trial, p) > E.plan_value(current, p) + 1e-9:
                current = trial
                improved = True
                break
    return current, rounds


def improve_by_dropping_two(plan, rings, p):
    def value_of_ring(ring):
        return E.ring_value(ring, p)
    rings_best_first = sorted(rings, key=value_of_ring, reverse=True)
    current, _ = improve_by_dropping_one(plan, rings, p)
    improved = True
    while improved:
        improved = False
        for i in range(len(current)):
            for j in range(i + 1, len(current)):
                drop_a = current[i]
                drop_b = current[j]
                trial = []
                for ring in current:
                    if ring != drop_a and ring != drop_b:
                        trial.append(ring)
                # refill without either dropped ring
                used = families_in(trial)
                for ring in rings_best_first:
                    if ring == drop_a or ring == drop_b:
                        continue
                    clashes = False
                    for family in ring:
                        if family in used:
                            clashes = True
                            break
                    if not clashes:
                        trial.append(ring)
                        for family in ring:
                            used.add(family)
                if E.plan_value(trial, p) > E.plan_value(current, p) + 1e-9:
                    current, _ = improve_by_dropping_one(trial, rings, p)
                    improved = True
                    break
            if improved:
                break
    return current


# ------------------------------------------------------------------ brute force (every subset)
def brute_force_best_value(rings, p):
    best = 0.0
    for size in range(1, len(rings) + 1):
        for combo in combinations(rings, size):
            used = set()
            ok = True
            for ring in combo:
                for family in ring:
                    if family in used:
                        ok = False
                    used.add(family)
            if ok:
                total = E.plan_value(list(combo), p)
                if total > best:
                    best = total
    return best


# ------------------------------------------------------------------ LP relaxation bound
def lp_relaxation_bound(rings, p):
    if len(rings) == 0:
        return 0.0
    problem = pulp.LpProblem("lp_relax", pulp.LpMaximize)
    xs = [pulp.LpVariable(f"x_{k}", lowBound=0, upBound=1, cat="Continuous") for k in range(len(rings))]
    problem += pulp.lpSum(E.ring_value(rings[k], p) * xs[k] for k in range(len(rings)))
    rings_of_family = {}
    for k in range(len(rings)):
        for family in rings[k]:
            rings_of_family.setdefault(family, []).append(xs[k])
    for family in rings_of_family:
        problem += pulp.lpSum(rings_of_family[family]) <= 1
    problem.solve(pulp.HiGHS(msg=False))
    return pulp.value(problem.objective)


def root_bound(rings, p):
    """The team's own most_we_could_add at the root (no families used)."""
    solver = E.CountingExactV0()
    solver.rings = rings
    solver.p = p
    solver.bound_calls = 0
    return solver.most_we_could_add(0, [])


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    rows = []
    property_failures = 0
    plans_checked = 0
    t_start = time.time()
    for n, seeds in PLAN.items():
        for seed in seeds:
            pool = E.make_pool(n, seed)
            rings = E.find_rings(pool, 3)
            for p in P_VALUES:
                t0 = time.perf_counter()
                ilp_plan = E.IlpSolver().solve(list(rings), p)
                ilp_seconds = time.perf_counter() - t0
                opt = E.plan_value(ilp_plan, p)
                greedy_plan = E.GreedySolver().solve(list(rings), p)
                greedy_value = E.plan_value(greedy_plan, p)
                t0 = time.perf_counter()
                ls1_plan, ls1_rounds = improve_by_dropping_one(greedy_plan, rings, p)
                ls1_seconds = time.perf_counter() - t0
                ls1_value = E.plan_value(ls1_plan, p)
                ls2_value = None
                if n <= 50:
                    ls2_value = E.plan_value(improve_by_dropping_two(greedy_plan, rings, p), p)
                lp_bound = lp_relaxation_bound(rings, p)
                rb = root_bound(rings, p)
                for plan in (ilp_plan, greedy_plan, ls1_plan):
                    plans_checked += 1
                    if E.plan_problems(plan, rings, pool, p):
                        property_failures += 1
                rows.append({"n": n, "seed": seed, "p": p, "rings": len(rings), "opt": opt,
                             "greedy": greedy_value, "ls1": ls1_value, "ls2": ls2_value,
                             "lp_bound": lp_bound, "root_bound": rb, "ilp_seconds": ilp_seconds,
                             "ls1_seconds": ls1_seconds, "ls1_rounds": ls1_rounds})
        print(f"n={n} done at {time.time() - t_start:.0f} s", flush=True)
        with open(OUT, "w") as f:
            json.dump({"rows": rows}, f)

    # Brute-force verifier on tiny pools: brute force vs team Exact vs ILP
    brute_rows = []
    for n in (6, 7, 8, 9):
        for seed in range(100):
            pool = E.make_pool(n, seed)
            rings = E.find_rings(pool, 3)
            if len(rings) > 16:
                continue
            for p in (1.0, 0.8, 0.6):
                b = brute_force_best_value(rings, p)
                x = E.plan_value(E.ExactSolver().solve(list(rings), p), p)
                i = E.plan_value(E.IlpSolver().solve(list(rings), p), p)
                brute_rows.append({"n": n, "seed": seed, "p": p, "rings": len(rings), "brute": b, "exact": x, "ilp": i})
    print(f"brute force done at {time.time() - t_start:.0f} s", flush=True)
    with open(OUT, "w") as f:
        json.dump({"rows": rows, "brute": brute_rows, "property_failures": property_failures,
                   "plans_checked": plans_checked}, f)
    print("saved", OUT, "property failures", property_failures, "of", plans_checked)


if __name__ == "__main__":
    main()
