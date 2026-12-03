"""Reproduce the saved headline exactly with the repo's own code (100 families x 20 pools, ILP)."""
import sys, time, json
sys.path.insert(0, "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap")
from pool import make_pool
from ilp import IlpSolver
from sweep import run_sweep, find_crossover, print_table
P_VALUES = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]
t0 = time.time()
pools = [make_pool(100, seed) for seed in range(20)]
rows = run_sweep(pools, P_VALUES, IlpSolver())
secs = time.time() - t0
print_table(rows)
print("crossover", find_crossover(rows), "seconds", round(secs, 1))
json.dump({"rows": rows, "crossover": find_crossover(rows), "seconds": secs},
          open(sys.argv[1], "w"), indent=1)
