"""Combine exp2_monte_carlo.py JSON outputs and print the tables used in the notes.

Usage: uv run python summarise_mc.py OUT1.json [OUT2.json ...]
"""

import json
import sys

from common import crossover, gain

POLICIES = ["two", "count", "exp", "rec", "uk"]
VARIANTS = ["a", "b1", "b2", "b3", "c"]

per_p = {}
meta = []
for path in sys.argv[1:]:
    d = json.load(open(path))
    meta.append((path.split("/")[-1], d["n_pools"], d["n_futures"], d["n_solve"], round(d["seconds"], 1)))
    for p_str in d["results"][0]["per_p"]:
        per_p[float(p_str)] = [r["per_p"][p_str] for r in d["results"]]
    sizes_any = d["results"]

print("runs:", meta)
n = len(sizes_any)
# p = 1: no failures, value = plan size. two/count/uk plan sizes are p-free; exp/rec at p=1 = count plan.
first_p = sorted(per_p)[0]
p1 = {}
for pol in ["two", "count", "uk"]:
    p1[pol] = sum(r["plan_sizes"][pol] for r in per_p[first_p]) / n
p1["exp"] = p1["count"]
p1["rec"] = p1["count"]

table = {}
for p in sorted(per_p, reverse=True):
    rows = per_p[p]
    table[p] = {}
    print(f"\np = {p}   (a, b1: {rows[0]['n_used']['a']} futures/pool; b2, b3, c: {rows[0]['n_used']['b2']} futures/pool)")
    print("| policy | exact k·p^k | MC (a) no recourse ± SE | (a) − exact | closed-form recourse | MC (b1) embedded 2-cycle ± SE | MC (b2) internal re-solve | MC (b3) oracle internal | MC (c) re-solve incl. unmatched |")
    print("|---|---|---|---|---|---|---|---|---|")
    for pol in POLICIES:
        ex = sum(r["exact"][pol] for r in rows) / n
        exr = sum(r["exact_rec"][pol] for r in rows) / n
        m = {}
        se = {}
        for v in VARIANTS + ["a_solve"]:
            m[v] = sum(r["mean"][pol][v] for r in rows) / n
            se[v] = (sum(r["var"][pol][v] / r["n_used"][v] for r in rows)) ** 0.5 / n
        table[p][pol] = m
        print(f"| {pol} | {ex:.2f} | {m['a']:.2f} ± {se['a']:.2f} | {m['a']-ex:+.2f} ({(m['a']-ex)/se['a']:+.1f} SE) | "
              f"{exr:.2f} | {m['b1']:.2f} ± {se['b1']:.2f} | {m['b2']:.2f} ± {se['b2']:.2f} | {m['b3']:.2f} | {m['c']:.2f} ± {se['c']:.2f} |")
    # the solve-subset's own (a), to show the b2/b3/c baseline of the 100-future subset
    print("  (a) on the 100-future subset: " + ", ".join(f"{pol} {table[p][pol]['a_solve']:.2f}" for pol in POLICIES))

grid = [1.0] + sorted(per_p, reverse=True)
print("\nGain over 2-way only (same recourse variant on both sides), % ; p* where gain < 5%")
print("| variant | policy | " + " | ".join(f"p={g}" for g in grid) + " | p* |")
print("|---|---|" + "---|" * (len(grid) + 1))
for v in VARIANTS:
    for pol in ["count", "exp", "rec", "uk"]:
        gains = [gain(p1[pol], p1["two"])]
        for p in grid[1:]:
            gains.append(gain(table[p][pol][v], table[p]["two"][v]))
        cx = crossover(grid, gains)
        print(f"| {v} | {pol} | " + " | ".join(f"{g:.1f}" for g in gains) + f" | {'stays ≥5% to 0.5' if cx is None else f'{cx:.3f}'} |")

print("\nShare of the transplants lost to failures (vs p=1 plan size) that each recourse variant wins back")
for p in grid[1:]:
    line = []
    for pol in POLICIES:
        size = p1[pol] if pol not in ["exp", "rec"] else sum(r["plan_sizes"][pol] for r in per_p[p]) / n
        lost = size - table[p][pol]["a_solve"]
        if lost > 0:
            line.append(f"{pol}: b2 {100*(table[p][pol]['b2']-table[p][pol]['a_solve'])/lost:.0f}%, "
                        f"c {100*(table[p][pol]['c']-table[p][pol]['a_solve'])/lost:.0f}%")
    print(f"  p={p}: " + "; ".join(line))
