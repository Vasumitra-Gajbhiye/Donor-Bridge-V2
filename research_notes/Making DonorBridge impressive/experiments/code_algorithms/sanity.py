import sys
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms")
from exp_common import *
variants = [CountingExactV0(), ExactSetV1(), ExactSetSortedDescV2(), ExactSetSortedAscV2b(), ExactMemoV3(), ExactMemoReducedV3b(), ExactIncumbentV4(), ExactFamilyV5()]
bad = 0
for seed in range(40):
    pool = make_pool(10, seed)
    rings = find_rings(pool, 3)
    for p in (1.0, 0.8, 0.6):
        ref = plan_value(IlpSolver().solve(list(rings), p), p)
        team = plan_value(ExactSolver().solve(list(rings), p), p)
        for v in variants:
            plan = v.solve(list(rings), p)
            val = plan_value(plan, p)
            pr = plan_problems(plan, rings, pool, p)
            if abs(val - ref) > 1e-9 or pr or abs(team-ref)>1e-9:
                bad += 1; print("MISMATCH", v.name, seed, p, val, ref, pr)
print("mismatches", bad)
import time
for n in [10, 12, 14, 16]:
    pool = make_pool(n, 0); rings = find_rings(pool, 3)
    for v in [ExactSolver()] + variants:
        t = time.perf_counter(); plan = v.solve(list(rings), 0.8); dt = time.perf_counter() - t
        print(n, len(rings), getattr(v, "name", "team ExactSolver"), round(dt, 4), getattr(v, "nodes", None), getattr(v, "bound_prunes", None))
