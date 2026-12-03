"""Print markdown tables from exp1 (current model / tissue sweep) and exp3 (Saidman sweep) JSON files."""

import json
import sys

from common import gain

TEAM_GRID = ["1.0", "0.9", "0.8", "0.7", "0.6", "0.5"]


def fmt(x):
    return "stays ≥5% to 0.5" if x is None else f"{x:.3f}"


def pct(h):
    tot = sum(h)
    if tot == 0:
        return "n/a"
    return f"{100*(tot-h[0])/tot:.1f}% (0/1/2/3: " + "/".join(f"{100*x/tot:.0f}" for x in h) + ")"


rows = []
for path in sys.argv[1:]:
    d = json.load(open(path))
    label = path.split("/")[-1].replace(".json", "")
    agg = d["agg"]
    per_p = d["per_p"]
    def key(p):
        for k in per_p:
            if abs(float(k) - float(p)) < 1e-9:
                return k
    print(f"\n### {label}")
    print(f"pools {agg['pools']}, arcs {agg['arcs']:.0f} (density {100*agg['arcs']/(agg['families']*(agg['families']-1)):.1f}%), "
          f"2-cycles {agg['n2']:.0f}, 3-cycles {agg['n3']:.0f}; 3-cycles with ≥1 back-arc: all {pct(agg['all3_hist'])}; "
          f"count plan {pct(agg['count_hist'])}; UK plan {pct(agg['uk_hist'])}")
    print("| p | 2-way | 3-way exp (k·p^k) | gain | exp plan + recourse | gain | recourse-aware plan | gain | count plan | gain | count + recourse | gain | UK-style + recourse | gain | exp-plan 3-cycles with back-arc |")
    print("|---|" + "---|" * 14)
    for p in TEAM_GRID + ["0.84", "0.82", "0.76", "0.66"]:
        r = per_p[key(p)]
        eh = r["exp_hist"]
        print(f"| {float(p):.2f} | {r['two']:.2f} | {r['exp']:.2f} | {gain(r['exp'], r['two']):.1f}% | {r['exp_rec']:.2f} | "
              f"{gain(r['exp_rec'], r['two']):.1f}% | {r['rec']:.2f} | {gain(r['rec'], r['two']):.1f}% | {r['count']:.2f} | "
              f"{gain(r['count'], r['two']):.1f}% | {r['count_rec']:.2f} | {gain(r['count_rec'], r['two']):.1f}% | "
              f"{r['uk_rec']:.2f} | {gain(r['uk_rec'], r['two']):.1f}% | {pct(eh)} |")
    c = d["cross"]
    print("p*: " + "; ".join(f"{pol}: team grid {fmt(c[pol]['team_grid'])}, fine {fmt(c[pol]['fine_grid'])}" for pol in c))
    if "halves" in d:
        print("p* (exp) on half-samples:", d["halves"])
    if "seconds" in d:
        print("runtime (s):", round(d["seconds"], 1))
