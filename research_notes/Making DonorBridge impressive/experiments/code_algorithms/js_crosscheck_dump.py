"""Dump Python results for many seeds so the JS port (web/kidney.js) can be compared."""
import os, sys, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exp_common as E
out = []
for n in (6, 10, 20, 50, 100):
    for seed in range(40 if n <= 20 else 10):
        pool = E.make_pool(n, seed)
        rings = E.find_rings(pool, 3)
        entry = {"n": n, "seed": seed,
                 "families": [[f.id, f.patient_blood, f.donor_blood] for f in pool.families],
                 "arrows": sorted([list(a) for a in pool.arrows]),
                 "rings": [list(r) for r in rings]}
        for p in (1.0, 0.8, 0.6):
            entry[f"greedy_{p}"] = [list(r) for r in E.GreedySolver().solve(list(rings), p)]
            if n <= 20:
                entry[f"exact_{p}"] = E.plan_value(E.ExactSolver().solve(list(rings), p), p)
            if n <= 50:
                entry[f"ilp_{p}"] = E.plan_value(E.IlpSolver().solve(list(rings), p), p)
        out.append(entry)
json.dump(out, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "results", "python_reference.json"), "w"))
print("dumped", len(out))
