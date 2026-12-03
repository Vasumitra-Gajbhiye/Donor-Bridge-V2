"""Check: does solving at p = 0.999 give 'max transplants, then fewest 3-way rings'? Also the 1% threshold interpolation."""
import sys, json
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness")
import numpy as np
from fractions import Fraction
from engine import RingModel, make_pool, find_rings
from analyze import load, e_matrix, crossing, P_FINE
recs = {r["seed"]: r for r in load("n100_part*.jsonl")}
ok = 0; tot = 0
for seed in range(0, 60):
    pool = make_pool(100, seed); rings = find_rings(pool, 3)
    m = RingModel(rings, [f.id for f in pool.families])
    n2, n3, _ = m.solve_lambda(1.5 * 0.999)
    r = recs[seed]
    tot += 1
    if 2 * n2 + 3 * n3 == r["Tstar"] and n3 == r["kmin"]:
        ok += 1
print(f"p=0.999 plan == (T*, kmin) in {ok}/{tot} pools (n=100)")
# 1% threshold: repo-style 6-point interpolation vs exact
rl = list(recs.values())
grid = np.array([1.0, 0.9, 0.8, 0.7, 0.6, 0.5])
E = e_matrix(rl, grid); M2 = np.array([r["M2"] for r in rl], float)
gain = 100 * (E.mean(0) / M2.mean() - 1)
for thr in [1.0, 3.0, 5.0]:
    six = None
    for i in range(len(grid)):
        if gain[i] < thr:
            six = grid[i] + (grid[i-1] - grid[i]) * (thr - gain[i]) / (gain[i-1] - gain[i]); break
    Ef = e_matrix(rl, P_FINE); gf = Ef.mean(0) / M2.mean() - 1
    print(f"threshold {thr}%: 6-point interp {six:.4f}  exact {crossing(P_FINE, gf, thr/100):.4f}")
