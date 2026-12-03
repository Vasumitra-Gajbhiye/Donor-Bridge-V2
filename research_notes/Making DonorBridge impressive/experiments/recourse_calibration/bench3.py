import sys, time
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration")
from common import *
import exp2_monte_carlo as m
import numpy as np, highspy
pool = make_pool(100, 0)
out_nb = {f.id: set() for f in pool.families}
for (i,j) in pool.arrows: out_nb[i].add(j)
rings = find_rings(pool, 3)
plan = solve_kpk(rings, 1.0)
rng = np.random.default_rng(1)
arc_list = sorted(pool.arrows); idx = {a:i for i,a in enumerate(arc_list)}
passes = rng.random(len(arc_list)) < 0.7
freed=set(); matched=set()
for r in plan:
    matched.update(r)
    if not all(passes[idx[a]] for a in m.ring_arcs(r)): freed.update(r)
allids = set(f.id for f in pool.families)
for name, S in [("freed", freed), ("freed+unmatched", freed | (allids-matched))]:
    c = m.cycles_among(S, out_nb, 3, lambda i,j: True)
    w = [len(r)*0.7**3 for r in c]
    print(name, len(S), "families", len(c), "cands")
    t=time.time(); 
    for _ in range(10): a = fast_solve(c, w)
    print("  fast_solve ms", (time.time()-t)/10*1000)
    t=time.time()
    for _ in range(10): b = small_solve(c, w)
    print("  small_solve ms", (time.time()-t)/10*1000)
