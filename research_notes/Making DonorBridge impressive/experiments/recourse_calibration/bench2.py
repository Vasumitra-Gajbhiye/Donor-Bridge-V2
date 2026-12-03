import time, sys
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration")
from common import *
print("max |small - highs| over 300 random instances:", check_small_solver())
rings = [(1,2),(2,3),(1,3),(3,4),(4,5),(1,2,3),(2,4,5),(5,6),(6,7),(1,6,7),(3,5,7)]
t=time.time()
for _ in range(200):
    small_solve(rings, [len(r) for r in rings])
print("small_solve ms", (time.time()-t)/200*1000)
