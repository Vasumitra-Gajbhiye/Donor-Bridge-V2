import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exp_common as E
out = []
for seed in range(100):
    rings = E.find_rings(E.make_pool(24, seed), 3)
    e = {"seed": seed, "rings": len(rings)}
    for p in (1.0, 0.7, 0.5, 0.3):
        e[str(p)] = E.plan_value(E.IlpSolver().solve(list(rings), p), p)
    out.append(e)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "results", "lab24_reference.json"), "w"))
print("max rings at n=24:", max(x["rings"] for x in out))
