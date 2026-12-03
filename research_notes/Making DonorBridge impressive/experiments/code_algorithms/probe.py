import sys, time
sys.path.insert(0, "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap")
from pool import make_pool
from rings import find_rings, plan_value
from greedy import GreedySolver
from exact import ExactSolver
from ilp import IlpSolver
import pulp
print("python", sys.version.split()[0], "pulp", pulp.__version__, "recursionlimit", sys.getrecursionlimit())
for n in [6, 8, 10, 12, 14, 16, 18, 20, 30, 50, 100, 200]:
    counts2=[];counts3=[];arrows=[];t_find=[]
    for seed in range(5):
        pool = make_pool(n, seed)
        t=time.perf_counter(); rings = find_rings(pool, 3); t_find.append(time.perf_counter()-t)
        counts2.append(sum(1 for r in rings if len(r)==2)); counts3.append(sum(1 for r in rings if len(r)==3)); arrows.append(len(pool.arrows))
    print(n, "arrows", sum(arrows)/5, "2rings", sum(counts2)/5, "3rings", sum(counts3)/5, "total", (sum(counts2)+sum(counts3))/5, "find_rings ms", round(1000*sum(t_find)/5,3))
