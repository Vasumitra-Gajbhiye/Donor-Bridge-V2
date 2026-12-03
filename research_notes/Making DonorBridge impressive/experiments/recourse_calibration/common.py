"""Shared helpers for the recourse / Monte Carlo / calibration experiments (scratch only).

The repo's kidney_swap modules are imported unchanged. The only extra here is a
faster direct-HiGHS ILP (same formulation as kidney_swap/ilp.py, no pulp file I/O)
so that thousands of small re-solves fit in the time budget. check_fast_solver()
proves it returns plans of the same value as IlpSolver.
"""

import sys

REPO = "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2"
sys.path.insert(0, REPO + "/kidney_swap")

import numpy as np
import highspy

import pool as pool_module
from pool import make_pool, can_give, Family, Pool
from rings import find_rings, ring_value, plan_value
from ilp import IlpSolver
from sweep import find_crossover


# ---------------------------------------------------------------- fast solver

def fast_solve(rings, weights):
    """Max sum of weights over rings, each family in at most one ring. Returns list of rings."""
    if len(rings) == 0:
        return []
    family_row = {}
    for ring in rings:
        for f in ring:
            if f not in family_row:
                family_row[f] = len(family_row)
    n = len(rings)
    m = len(family_row)
    starts = [0]
    index = []
    for ring in rings:
        for f in ring:
            index.append(family_row[f])
        starts.append(len(index))
    h = highspy.Highs()
    h.setOptionValue("output_flag", False)
    h.setOptionValue("mip_rel_gap", 0.0)
    lp = highspy.HighsLp()
    lp.num_col_ = n
    lp.num_row_ = m
    lp.col_cost_ = np.array(weights, dtype=float)
    lp.col_lower_ = np.zeros(n)
    lp.col_upper_ = np.ones(n)
    lp.row_lower_ = np.full(m, -highspy.kHighsInf)
    lp.row_upper_ = np.ones(m)
    lp.a_matrix_.format_ = highspy.MatrixFormat.kColwise
    lp.a_matrix_.start_ = np.array(starts, dtype=np.int32)
    lp.a_matrix_.index_ = np.array(index, dtype=np.int32)
    lp.a_matrix_.value_ = np.ones(len(index))
    lp.integrality_ = [highspy.HighsVarType.kInteger] * n
    lp.sense_ = highspy.ObjSense.kMaximize
    h.passModel(lp)
    h.run()
    values = h.getSolution().col_value
    plan = []
    for k in range(n):
        if values[k] > 0.5:
            plan.append(rings[k])
    return plan


def solve_kpk(rings, p):
    """Same objective as IlpSolver.solve(rings, p): k * p**k per ring."""
    weights = [ring_value(r, p) for r in rings]
    return fast_solve(rings, weights)


def check_fast_solver(n_pools=5):
    """Compare fast_solve with the repo's IlpSolver on a few 100-family pools."""
    worst = 0.0
    for seed in range(n_pools):
        pool = make_pool(100, seed)
        rings = find_rings(pool, 3)
        for p in [1.0, 0.8, 0.6]:
            a = plan_value(IlpSolver().solve(rings, p), p)
            b = plan_value(solve_kpk(rings, p), p)
            worst = max(worst, abs(a - b))
    return worst


# ---------------------------------------------------------------- back-arcs / recourse

def back_arcs_of(ring, arrows):
    """For a 3-ring (a,b,c) = a->b->c->a return the list of embedded 2-cycles (as pairs).

    Back-arc b->a makes 2-cycle (a,b); c->b makes (b,c); a->c makes (c,a).
    """
    a, b, c = ring
    embedded = []
    if (b, a) in arrows:
        embedded.append((a, b))
    if (c, b) in arrows:
        embedded.append((b, c))
    if (a, c) in arrows:
        embedded.append((c, a))
    return embedded


def three_ring_value_with_recourse(number_of_back_arcs, p):
    """Exact expected transplants of a 3-ring whose embedded 2-cycles act as a fallback.

    Every arc (ring arcs and back-arcs) passes independently with chance p.
    If all 3 ring arcs pass -> 3. Otherwise, if some embedded 2-cycle has both arcs
    passing -> 2 (only one can go: any two embedded 2-cycles share a family).
      0 back-arcs: 3p^3
      1 back-arc : 3p^3 + 2 p^2 (1 - p^2)
      2 back-arcs: 3p^3 + 2 (2p^2 - 3p^4 + p^5)
      3 back-arcs: 3p^3 + 2 (3p^2 - 6p^4 + 3p^5)
    """
    full = 3 * p ** 3
    if number_of_back_arcs == 0:
        return full
    if number_of_back_arcs == 1:
        return full + 2 * p ** 2 * (1 - p ** 2)
    if number_of_back_arcs == 2:
        return full + 2 * (2 * p ** 2 - 3 * p ** 4 + p ** 5)
    return full + 2 * (3 * p ** 2 - 6 * p ** 4 + 3 * p ** 5)


def recourse_value(ring, p, arrows):
    if len(ring) == 2:
        return 2 * p ** 2
    return three_ring_value_with_recourse(len(back_arcs_of(ring, arrows)), p)


def plan_value_recourse(plan, p, arrows):
    total = 0.0
    for ring in plan:
        total += recourse_value(ring, p, arrows)
    return total


def solve_recourse(rings, p, arrows):
    weights = [recourse_value(r, p, arrows) for r in rings]
    return fast_solve(rings, weights)


def solve_uk_style(rings, arrows):
    """UK-style lexicographic objective (Manlove & O'Malley 2015), p-free:
    1) max effective 2-ways (2-cycles + 3-cycles with >=1 back-arc),
    2) max transplants, 3) min 3-cycles, 4) max back-arcs in 3-cycles.
    (5th objective, max score, is not modelled: no scores in our pools.)
    Implemented with big multipliers; with <=100 families every term < 1000.
    """
    weights = []
    for r in rings:
        if len(r) == 2:
            effective, size, three, backs = 1, 2, 0, 0
        else:
            backs = len(back_arcs_of(r, arrows))
            effective = 1 if backs > 0 else 0
            size, three = 3, 1
        w = effective * 1e9 + size * 1e6 - three * 1e3 + backs
        weights.append(w)
    return fast_solve(rings, weights)


# ---------------------------------------------------------------- sweep helpers

def crossover(p_values, gains, threshold=5.0):
    rows = []
    for p, g in zip(p_values, gains):
        rows.append({"p": p, "gain_by_expected": g})
    return find_crossover(rows, threshold)


def gain(three, two):
    if two == 0:
        return 0.0
    return (three - two) / two * 100.0


if __name__ == "__main__":
    import time
    t = time.time()
    print("max |fast - pulp| over 5 pools x 3 p:", check_fast_solver())
    print("seconds", round(time.time() - t, 1))
    for b in range(4):
        print(b, [round(three_ring_value_with_recourse(b, p), 4) for p in [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]])


# ---------------------------------------------------------------- tiny exact solver for small re-solves

def _exact_component(rings, weights):
    memo = {}

    def best(remaining):
        if not remaining:
            return 0.0, ()
        if remaining in memo:
            return memo[remaining]
        count = {}
        for k in remaining:
            for f in rings[k]:
                count[f] = count.get(f, 0) + 1
        family = min(count, key=lambda f: (count[f], f))
        without = frozenset(k for k in remaining if family not in rings[k])
        best_value, best_pick = best(without)
        for k in remaining:
            if family in rings[k]:
                members = set(rings[k])
                rest = frozenset(j for j in remaining if not (members & set(rings[j])))
                v, pick = best(rest)
                v = v + weights[k]
                if v > best_value + 1e-12:
                    best_value, best_pick = v, pick + (k,)
        memo[remaining] = (best_value, best_pick)
        return best_value, best_pick

    value, pick = best(frozenset(range(len(rings))))
    return [rings[k] for k in pick]


def small_solve(rings, weights, limit=24):
    """Exact max-weight ring packing: split into connected components; tiny components are
    solved by memoised branching, bigger ones by HiGHS (fast_solve)."""
    if len(rings) == 0:
        return []
    parent = {}

    def find(x):
        while parent[x] != x:
            parent[x] = parent[parent[x]]
            x = parent[x]
        return x

    for r in rings:
        for f in r:
            if f not in parent:
                parent[f] = f
        root = find(r[0])
        for f in r[1:]:
            other = find(f)
            if other != root:
                parent[other] = root
    groups = {}
    for k, r in enumerate(rings):
        groups.setdefault(find(r[0]), []).append(k)
    plan = []
    for root, ks in groups.items():
        sub_rings = [rings[k] for k in ks]
        sub_weights = [weights[k] for k in ks]
        if len(ks) == 1:
            if sub_weights[0] > 0:
                plan.append(sub_rings[0])
        elif len(ks) <= limit:
            plan.extend(_exact_component(sub_rings, sub_weights))
        else:
            plan.extend(fast_solve(sub_rings, sub_weights))
    return plan


def check_small_solver(trials=300):
    import random
    rnd = random.Random(7)
    worst = 0.0
    for t in range(trials):
        n = rnd.randint(3, 14)
        rings = set()
        for _ in range(rnd.randint(1, 40)):
            k = rnd.choice([2, 3])
            members = tuple(rnd.sample(range(1, n + 1), k))
            rings.add(members)
        rings = list(rings)
        p = rnd.choice([1.0, 0.8, 0.6])
        weights = [len(r) * p ** rnd.randint(0, len(r)) for r in rings]
        a = sum(weights[rings.index(r)] for r in small_solve(rings, weights))
        b = sum(weights[rings.index(r)] for r in fast_solve(rings, weights))
        worst = max(worst, abs(a - b))
    return worst
