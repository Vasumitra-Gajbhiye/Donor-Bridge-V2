"""How many 3-way rings in the p=0.8 expected-value plan contain an embedded 2-way swap (a back-arc)?"""
import sys, time
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness")
from fractions import Fraction
from engine import RingModel, make_pool, find_rings
t0 = time.time()
tot3 = 0; withback = 0; pools = 0
for seed in range(int(sys.argv[1]), int(sys.argv[2])):
    pool = make_pool(100, seed)
    rings = find_rings(pool, 3)
    m = RingModel(rings, [f.id for f in pool.families])
    _, n3, x = m.solve_lambda(Fraction(6, 5))      # p = 0.8
    for r in m.plan_from_x(x):
        if len(r) == 3:
            a, b, c = r
            tot3 += 1
            if (b, a) in pool.arrows or (c, b) in pool.arrows or (a, c) in pool.arrows:
                withback += 1
    pools += 1
print(f"pools {pools}: 3-cycles in p=0.8 plans {tot3}, with a back-arc {withback} ({withback/max(tot3,1):.1%}); {time.time()-t0:.1f}s")
