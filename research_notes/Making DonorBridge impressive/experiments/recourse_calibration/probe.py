import sys, time
sys.path.insert(0, "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap")
from pool import make_pool
from rings import find_rings, plan_value
from ilp import IlpSolver
for seed in range(3):
    t=time.time(); pool = make_pool(100, seed); rings = find_rings(pool, 3); t1=time.time()-t
    n2 = sum(1 for r in rings if len(r)==2); n3=len(rings)-n2
    t=time.time(); plan = IlpSolver().solve(rings, 0.8); t2=time.time()-t
    print(seed, "arcs", len(pool.arrows), "2cyc", n2, "3cyc", n3, "gen+find %.2fs"%t1, "ilp %.2fs"%t2, "val", plan_value(plan,0.8))
