import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exp_common as E
from highspy_ilp import ilp_with_highspy
import highspy
print("highspy version", getattr(highspy, "__version__", "?"))
bad = 0; t_direct = 0; t_pulp = 0
for seed in range(20):
    pool = E.make_pool(100, seed); rings = E.find_rings(pool, 3)
    for p in (1.0, 0.8):
        t = time.perf_counter(); a = E.plan_value(ilp_with_highspy(rings, p), p); t_direct += time.perf_counter() - t
        t = time.perf_counter(); b = E.plan_value(E.IlpSolver().solve(list(rings), p), p); t_pulp += time.perf_counter() - t
        if abs(a - b) > 1e-9: bad += 1
print("mismatches", bad, "of 40; mean seconds highspy-direct %.3f, pulp+HiGHS %.3f" % (t_direct / 40, t_pulp / 40))
