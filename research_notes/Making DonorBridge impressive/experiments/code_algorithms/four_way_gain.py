"""Gain from allowing 4-way rings (ILP), n = 50 seeds 0-19 and n = 100 seeds 0-1; prints as it goes."""
import os, sys, time, json
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exp_common as E
from bench_dfs_rings import find_rings_up_to
rows = []
for n, seeds in ((50, range(20)), (100, range(2))):
    for seed in seeds:
        rings4 = find_rings_up_to(E.make_pool(n, seed), 4)
        rings3 = [r for r in rings4 if len(r) <= 3]
        rings2 = [r for r in rings4 if len(r) == 2]
        for p in (1.0, 0.9, 0.8, 0.7):
            v2 = E.plan_value(E.IlpSolver().solve(rings2, p), p)
            v3 = E.plan_value(E.IlpSolver().solve(rings3, p), p)
            t = time.perf_counter()
            plan4 = E.IlpSolver().solve(rings4, p)
            t4 = time.perf_counter() - t
            v4 = E.plan_value(plan4, p)
            fours = sum(1 for r in plan4 if len(r) == 4)
            rows.append({"n": n, "seed": seed, "p": p, "v2": v2, "v3": v3, "v4": v4, "rings4": len(rings4), "t4": t4, "four_in_plan": fours})
            print(n, seed, p, len(rings4), round(v2, 3), round(v3, 3), round(v4, 3), fours, round(t4, 2), flush=True)
json.dump(rows, open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "results", "four_way.json"), "w"))
for n in (50, 100):
    for p in (1.0, 0.9, 0.8, 0.7):
        rs = [r for r in rows if r["n"] == n and r["p"] == p]
        s2 = sum(r["v2"] for r in rs); s3 = sum(r["v3"] for r in rs); s4 = sum(r["v4"] for r in rs)
        print(f"n={n} p={p} pools={len(rs)}: 2-way {s2/len(rs):.2f} | <=3 {s3/len(rs):.2f} (+{(s3-s2)/s2*100:.1f}% vs 2-way) | <=4 {s4/len(rs):.2f} (+{(s4-s3)/s3*100:.2f}% vs <=3; +{(s4-s2)/s2*100:.1f}% vs 2-way) | 4-rings used {sum(r['four_in_plan'] for r in rs)} | ILP(4) mean {sum(r['t4'] for r in rs)/len(rs):.1f} s")
