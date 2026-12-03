"""Run analyse_pool for a range of seeds and save one JSON line per pool.

usage: run_pools.py N SEED_START SEED_END OUT.jsonl [--repo] [--plans] [--tissue 0.7]
"""
import sys, json, time
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness")
from engine import analyse_pool

n = int(sys.argv[1]); s0 = int(sys.argv[2]); s1 = int(sys.argv[3]); out = sys.argv[4]
repo = "--repo" in sys.argv
plans = "--plans" in sys.argv
tissue = None
if "--tissue" in sys.argv:
    tissue = float(sys.argv[sys.argv.index("--tissue") + 1])
t0 = time.time()
with open(out, "w") as fh:
    for seed in range(s0, s1):
        rec = analyse_pool(n, seed, with_repo_ilp=repo, with_plans=plans, tissue=tissue, lite=("--lite" in sys.argv))
        fh.write(json.dumps(rec) + "\n")
        fh.flush()
print(f"n={n} seeds {s0}..{s1-1} done in {time.time()-t0:.1f}s -> {out}")
