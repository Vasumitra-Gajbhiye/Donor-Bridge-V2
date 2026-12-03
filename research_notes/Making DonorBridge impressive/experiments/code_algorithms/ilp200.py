"""One ILP solve at 200 families (seed 0 and 2, p = 0.8 and 1.0), with HiGHS's own time limit of 240 s."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exp_common as E
import pulp
for seed in (0, 2):
    rings = E.find_rings(E.make_pool(200, seed), 3)
    for p in (1.0, 0.8):
        prob = pulp.LpProblem("x", pulp.LpMaximize)
        xs = [pulp.LpVariable(f"r{k}", cat="Binary") for k in range(len(rings))]
        prob += pulp.lpSum(E.ring_value(rings[k], p) * xs[k] for k in range(len(rings)))
        by = {}
        for k in range(len(rings)):
            for f in rings[k]:
                by.setdefault(f, []).append(xs[k])
        for f in by:
            prob += pulp.lpSum(by[f]) <= 1
        t = time.perf_counter()
        prob.solve(pulp.HiGHS(msg=False, timeLimit=240))
        dt = time.perf_counter() - t
        print(f"n=200 seed={seed} p={p} rings={len(rings)} status={pulp.LpStatus[prob.status]} seconds={dt:.1f} value={pulp.value(prob.objective):.3f}", flush=True)
