"""Time the team's run_sweep (100 families x 20 pools, as in main.py) against a version that
solves the 2-way plan once per pool (all 2-way swaps are worth 2p^2, so the best 2-way plan
is the same for every p > 0). Checks the rows are identical. Writes nothing into the repo."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ["MPLBACKEND"] = "Agg"
import exp_common as E
from sweep import run_sweep, find_crossover

P_VALUES = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]

def run_sweep_two_way_once(pools, p_values, solver):
    totals = {}
    for p in p_values:
        totals[p] = [0.0, 0.0, 0.0]
    for pool in pools:
        rings = E.find_rings(pool, 3)
        two_way_rings = []
        for ring in rings:
            if len(ring) == 2:
                two_way_rings.append(ring)
        two_way_plan = solver.solve(two_way_rings, 1.0)   # same best plan for every p
        count_plan = solver.solve(rings, 1.0)
        for p in p_values:
            expected_plan = solver.solve(rings, p)
            totals[p][0] += E.plan_value(two_way_plan, p)
            totals[p][1] += E.plan_value(count_plan, p)
            totals[p][2] += E.plan_value(expected_plan, p)
    rows = []
    for p in p_values:
        two, count, expected = [t / len(pools) for t in totals[p]]
        rows.append({"p": p, "two_way": two, "three_by_count": count, "three_by_expected": expected,
                     "gain_by_count": (count - two) / two * 100 if two else 0,
                     "gain_by_expected": (expected - two) / two * 100 if two else 0})
    return rows

pools = [E.make_pool(100, seed) for seed in range(20)]
calls = {"n": 0}
class CountingIlp:
    def solve(self, rings, p):
        calls["n"] += 1
        return E.IlpSolver().solve(rings, p)
t = time.perf_counter(); rows_a = run_sweep(pools, P_VALUES, CountingIlp()); ta = time.perf_counter() - t; ca = calls["n"]
calls["n"] = 0
t = time.perf_counter(); rows_b = run_sweep_two_way_once(pools, P_VALUES, CountingIlp()); tb = time.perf_counter() - t; cb = calls["n"]
same = all(abs(a[k] - b[k]) < 1e-9 for a, b in zip(rows_a, rows_b) for k in a)
print(f"team run_sweep: {ta:.1f} s, {ca} ILP solves; two-way-once: {tb:.1f} s, {cb} ILP solves; identical rows: {same}")
print("crossover (team rows):", find_crossover(rows_a))
for r in rows_a:
    print(r["p"], round(r["two_way"], 3), round(r["three_by_count"], 3), round(r["three_by_expected"], 3), round(r["gain_by_count"], 2), round(r["gain_by_expected"], 2))
