"""usage: run_arrow.py ARROW_PASS SEED_START SEED_END OUT.jsonl   (n = 100, entry_pass fixed at 0.89)"""
import sys, json, time
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness")
import engine
from pool_variant import make_pool_variant
arrow = float(sys.argv[1]); s0 = int(sys.argv[2]); s1 = int(sys.argv[3]); out = sys.argv[4]
def maker(n, seed):
    return make_pool_variant(n, seed, entry_pass=0.89, arrow_pass=arrow)
engine.make_pool = maker
t0 = time.time()
with open(out, "w") as fh:
    for seed in range(s0, s1):
        rec = engine.analyse_pool(100, seed, with_plans=True)
        rec["tissue"] = -1.0
        rec["arrow_pass"] = arrow
        fh.write(json.dumps(rec) + "\n"); fh.flush()
print(f"arrow {arrow} seeds {s0}..{s1-1} done in {time.time()-t0:.1f}s")
