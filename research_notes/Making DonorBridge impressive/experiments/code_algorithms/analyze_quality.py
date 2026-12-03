import json, statistics
d = json.load(open("/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/results/quality.json"))
rows = d["rows"]
print("property failures", d["property_failures"], "of", d["plans_checked"])
print("n    p   pools  greedy_opt%  mean_gap%  worst_gap%   LS1_opt%  LS1_mean%  LS1_worst%   LS2_opt%  LS2_worst%  LP=opt%  mean_LPgap%  max_LPgap%  rootbound_gap%  ilp_s_mean")
for n in (10, 20, 50, 100):
    for p in (1.0, 0.9, 0.8, 0.7, 0.6):
        rs = [r for r in rows if r["n"]==n and r["p"]==p and r["opt"]>0]
        def gap(v, r): return (r["opt"]-v)/r["opt"]*100
        g = [gap(r["greedy"], r) for r in rs]
        l1 = [gap(r["ls1"], r) for r in rs]
        l2 = [gap(r["ls2"], r) for r in rs if r["ls2"] is not None]
        lp = [(r["lp_bound"]-r["opt"])/r["opt"]*100 for r in rs]
        rb = [(r["root_bound"]-r["opt"])/r["opt"]*100 for r in rs]
        opt_g = sum(1 for x in g if x < 1e-7)/len(g)*100
        opt_l1 = sum(1 for x in l1 if x < 1e-7)/len(l1)*100
        opt_l2 = (sum(1 for x in l2 if x < 1e-7)/len(l2)*100) if l2 else float('nan')
        lp_eq = sum(1 for x in lp if x < 1e-6)/len(lp)*100
        print(f"{n:3d} {p:.1f} {len(rs):5d}  {opt_g:9.1f}  {statistics.mean(g):9.2f}  {max(g):9.2f}   {opt_l1:8.1f}  {statistics.mean(l1):8.3f}  {max(l1):9.2f}   {opt_l2:8.1f}  {max(l2) if l2 else float('nan'):9.2f}  {lp_eq:6.1f}  {statistics.mean(lp):10.3f}  {max(lp):10.3f}  {statistics.mean(rb):12.1f}  {statistics.mean(r['ilp_seconds'] for r in rs):.3f}")
zero = [r for r in rows if r["opt"]==0]
print("pools with opt 0:", len(zero), "of", len(rows))
b = d["brute"]
dis = [x for x in b if abs(x["brute"]-x["exact"])>1e-9 or abs(x["brute"]-x["ilp"])>1e-9]
print("brute-force rows", len(b), "disagreements", len(dis), "max rings", max(x["rings"] for x in b), "distinct pools", len(set((x["n"],x["seed"]) for x in b)))
# LS time at n=100
rs = [r for r in rows if r["n"]==100]
print("LS1 seconds n=100 mean/max", statistics.mean(r["ls1_seconds"] for r in rs), max(r["ls1_seconds"] for r in rs))
