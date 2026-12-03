"""Experiment 1 (+ tissue sweep): current repo model, closed-form scoring with and without back-arc recourse.

Usage: uv run python exp1_current_model.py TISSUE N_POOLS N_FAMILIES OUT_JSON
Seeds 0..N_POOLS-1, exactly like kidney_swap/main.py (make_pool(n, seed)).
"""

import json
import sys
import time
from multiprocessing import Pool as ProcessPool

from common import crossover, gain
from sweep_lib import analyse_pool, aggregate, POLICIES

FINE_GRID = [round(1.0 - 0.02 * i, 2) for i in range(26)]   # 1.00 .. 0.50
TEAM_GRID = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]


def work(args):
    tissue, n_families, seed = args
    import pool as pool_module
    pool_module.TISSUE_PASS_CHANCE = tissue
    pool = pool_module.make_pool(n_families, seed)
    return analyse_pool(pool, FINE_GRID)


def summarise(agg, label):
    lines = []
    lines.append(f"== {label}: pools={agg['pools']} families={agg['families']:.0f} arcs={agg['arcs']:.0f} "
                 f"2-cycles={agg['n2']:.1f} 3-cycles={agg['n3']:.1f}")
    h = agg["all3_hist"]
    tot = sum(h)
    lines.append("all 3-cycles by #back-arcs 0/1/2/3: " + " / ".join(f"{100*x/tot:.1f}%" for x in h)
                 + f"  (>=1: {100*(tot-h[0])/tot:.1f}%)")
    for key in ["count_hist", "uk_hist"]:
        h = agg[key]
        tot = sum(h)
        if tot:
            lines.append(f"{key} chosen 3-cycles (n={tot}) 0/1/2/3: " + " / ".join(f"{100*x/tot:.1f}%" for x in h)
                         + f"  (>=1: {100*(tot-h[0])/tot:.1f}%)")
    lines.append(f"2-way max pairs={agg['two_pairs']:.2f}  count-plan size={agg['count_size']:.2f}  uk-plan size={agg['uk_size']:.2f}")
    header = "   p   " + "  ".join(f"{pol:>9}" for pol in POLICIES) + "   g_exp  g_exprec  g_rec  g_cnt g_cntrec g_ukrec | exp3>=1ba rec3>=1ba exp_n3 rec_n3"
    lines.append(header)
    gains = {pol: [] for pol in POLICIES}
    for p in FINE_GRID:
        row = agg["per_p"][p]
        for pol in POLICIES:
            gains[pol].append(gain(row[pol], row["two"]))
        if p in TEAM_GRID or abs(p * 100 % 4) < 1e-9 or True:
            eh = row["exp_hist"]; rh = row["rec_hist"]
            e1 = 100 * (sum(eh) - eh[0]) / sum(eh) if sum(eh) else float("nan")
            r1 = 100 * (sum(rh) - rh[0]) / sum(rh) if sum(rh) else float("nan")
            lines.append(f"{p:4.2f}  " + "  ".join(f"{row[pol]:9.3f}" for pol in POLICIES)
                         + f"  {gains['exp'][-1]:6.1f}  {gains['exp_rec'][-1]:6.1f}  {gains['rec'][-1]:6.1f}"
                         + f"  {gains['count'][-1]:6.1f}  {gains['count_rec'][-1]:6.1f}  {gains['uk_rec'][-1]:6.1f}"
                         + f" | {e1:6.1f}%  {r1:6.1f}%  {row['exp_n3']:5.2f}  {row['rec_n3']:5.2f}")
    cross = {}
    for pol in ["exp", "exp_rec", "rec", "count", "count_rec", "uk_rec", "uk_kpk"]:
        team_gains = [gains[pol][FINE_GRID.index(p)] for p in TEAM_GRID]
        cross[pol] = {"team_grid": crossover(TEAM_GRID, team_gains), "fine_grid": crossover(FINE_GRID, gains[pol])}
    lines.append("p* (gain < 5%): " + "; ".join(
        f"{pol}: team-grid {c['team_grid'] if c['team_grid'] is None else round(c['team_grid'],3)}, fine {c['fine_grid'] if c['fine_grid'] is None else round(c['fine_grid'],3)}"
        for pol, c in cross.items()))
    return "\n".join(lines), cross, gains


if __name__ == "__main__":
    tissue = float(sys.argv[1])
    n_pools = int(sys.argv[2])
    n_families = int(sys.argv[3])
    out_path = sys.argv[4]
    start = time.time()
    jobs = [(tissue, n_families, seed) for seed in range(n_pools)]
    with ProcessPool(8) as pp:
        results = pp.map(work, jobs)
    agg = aggregate(results, FINE_GRID)
    seconds = time.time() - start
    text, cross, gains = summarise(agg, f"current model, TISSUE_PASS_CHANCE={tissue}, seeds 0..{n_pools-1}")
    print(text)
    print(f"runtime {seconds:.1f}s (8 processes)")
    # per-pool gain at p=1 and 0.8 for a standard error
    per_pool_g1 = [gain(r["per_p"][1.0]["exp"], r["per_p"][1.0]["two"]) for r in results]
    mean = sum(per_pool_g1) / len(per_pool_g1)
    sd = (sum((x - mean) ** 2 for x in per_pool_g1) / (len(per_pool_g1) - 1)) ** 0.5
    print(f"per-pool gain at p=1: mean {mean:.2f}% sd {sd:.2f}% se {sd/len(per_pool_g1)**0.5:.2f}%")
    with open(out_path, "w") as f:
        json.dump({"tissue": tissue, "n_pools": n_pools, "n_families": n_families, "seconds": seconds,
                   "agg": {k: v for k, v in agg.items() if k != "per_p"},
                   "per_p": {str(p): agg["per_p"][p] for p in FINE_GRID},
                   "cross": cross, "gains": gains, "per_pool": results}, f, default=str)
