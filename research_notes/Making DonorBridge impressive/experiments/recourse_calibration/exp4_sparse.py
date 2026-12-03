"""Experiment 4: does recourse still remove p* when the graph is SPARSE?

Variants (US ABO, n = 100):
  local_pra : Saidman generator but with Saidman's local-patient PRA mix (47% low / 18% medium / 36% high,
              Saidman 2006 'Makeup of Patient Data Set'), same 5/45/90% crossmatch chances.
  thin_X    : standard Saidman pool, then every arrow kept with chance X (X chosen so density ~ UK NLDKSS
              2008-12 average 1881 arcs / (164*163) = 7.0%).
Usage: uv run python exp4_sparse.py VARIANT N_POOLS OUT_JSON
"""
import json, random, sys, time
from multiprocessing import Pool as ProcessPool
import saidman_pool
from saidman_pool import make_saidman_pool, US_ABO
from common import Pool, gain
from sweep_lib import analyse_pool, aggregate
from exp1_current_model import FINE_GRID, summarise


def work(args):
    variant, seed = args
    if variant == "local_pra":
        saidman_pool.PRA_BANDS = [("low", 0.47, 0.05), ("medium", 0.18, 0.45), ("high", 0.36, 0.90)]
        pool, drawn = make_saidman_pool(100, seed, US_ABO)
    else:
        keep = float(variant.split("_")[1])
        pool, drawn = make_saidman_pool(100, seed, US_ABO)
        rng = random.Random(10_000 + seed)
        kept = set(a for a in sorted(pool.arrows) if rng.random() < keep)
        pool = Pool(pool.families, kept)
    return analyse_pool(pool, FINE_GRID)


if __name__ == "__main__":
    variant, n_pools, out = sys.argv[1], int(sys.argv[2]), sys.argv[3]
    t = time.time()
    with ProcessPool(10) as pp:
        results = pp.map(work, [(variant, s) for s in range(n_pools)])
    agg = aggregate(results, FINE_GRID)
    text, cross, gains = summarise(agg, f"sparse variant {variant}, US ABO, seeds 0..{n_pools-1}")
    print(text)
    print(f"density {100*agg['arcs']/9900:.1f}%  runtime {time.time()-t:.1f}s")
    json.dump({"variant": variant, "n_pools": n_pools, "agg": {k: v for k, v in agg.items() if k != 'per_p'},
               "per_p": {str(p): agg["per_p"][p] for p in FINE_GRID}, "cross": cross, "gains": gains,
               "seconds": time.time() - t}, open(out, "w"))
