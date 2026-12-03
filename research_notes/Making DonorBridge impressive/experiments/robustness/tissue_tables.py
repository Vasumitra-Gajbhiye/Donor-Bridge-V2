"""Tissue-chance sensitivity at n = 100.
coupled  : the repo's single TISSUE_PASS_CHANCE changed (it also decides who ENTERS the pool) -> out/tissue0x0.jsonl
arrow-only: entry chance kept at 0.89, only the arrow chance changed (pool_variant.py)      -> out/arrow0.x_part*.jsonl"""
import sys, glob, json
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness")
import numpy as np
from analyze import load, pstar_summary, breakpoints, policy_counts, boot_index, D

def load_arrow(a):
    recs = []
    for p in sorted(glob.glob(D + f"/arrow{a}_part*.jsonl")):
        for line in open(p):
            recs.append(json.loads(line))
    recs.sort(key=lambda r: r["seed"])
    return recs

sets = [("coupled 0.50", load("tissue*.jsonl", tissue=0.5)), ("coupled 0.70", load("tissue*.jsonl", tissue=0.7)),
        ("baseline 0.89", load("n100_part*.jsonl")),
        ("arrow-only 0.70", load_arrow("0.7")), ("arrow-only 0.50", load_arrow("0.5"))]
print("| setting | pools (seeds) | arrows (share of 9,900) | O donors / O patients per pool | 2-way @1 | 3-way @1 | blood ceiling | gain @1 [95% CI] | exact p* [95% CI] | closed form | pools where a 3-way ring helps at every p | by-count = 2-way at p (ties->2-way / ties->3-way) | s/pool |")
print("|---|---|---|---|---|---|---|---|---|---|---|---|---|")
for label, recs in sets:
    r = pstar_summary(recs, label, show=False)
    arrows = np.mean([x["arrows"] for x in recs])
    od = np.mean([sum(v for t, v in x["types"].items() if t.endswith("-O")) for x in recs])
    op = np.mean([sum(v for t, v in x["types"].items() if t.startswith("O-")) for x in recs])
    M2 = np.array([x["M2"] for x in recs], float); T = np.array([x["Tstar"] for x in recs], float)
    cb = np.mean([x["ceiling_blood_only"] for x in recs])
    idx = boot_index(len(recs)); gb = T[idx].mean(1) / (2 * M2[idx]).mean(1) - 1
    c, f = breakpoints(recs)
    always = f.get("0", 0)
    pol = {}
    for x in recs:
        for k, v in policy_counts(x).items():
            pol.setdefault(k, []).append(v)
    p0 = []
    for k in ["lexi_more2", "lexi_more3"]:
        arr = np.array(pol[k], float)
        p0.append((M2.mean() - arr[:, 0].mean()) / (1.5 * arr[:, 1].mean()))
    secs = np.mean([x["seconds"] for x in recs])
    print(f"| {label} | {len(recs)} ({recs[0]['seed']}-{recs[-1]['seed']}) | {arrows:.0f} ({arrows/9900:.1%}) | {od:.1f} / {op:.1f} | {2*M2.mean():.2f} | {T.mean():.2f} | {cb:.2f} | "
          f"{100*r['gain1']:.1f}% [{100*np.percentile(gb,2.5):.1f}, {100*np.percentile(gb,97.5):.1f}] | {r['pstar']:.3f} [{r['lo']:.3f}, {r['hi']:.3f}] | {r['closed']:.3f} | {always} | {p0[0]:.3f} / {p0[1]:.3f} | {secs:.1f} |")
    print("   breakpoints:", c, " first:", f)
