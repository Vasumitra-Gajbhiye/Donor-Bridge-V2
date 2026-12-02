"""Run the real experiments and save the numbers for the web page.

The web page (web/index.html) can make pools and solve small ones by itself,
but the big sweep (100 families x 20 pools) needs the ILP solver, which only runs in Python.
So this script runs:
  1. the sweep from main.py (same pools, same p values, same solver), and
  2. the Exact vs ILP comparison from compare_solvers.py,
and writes every number into web/data/results.js for the page to read.

Run it from the project folder:
    uv run python web/export_results.py

It takes a few minutes. Run it again whenever the code in kidney_swap/ changes.
"""

import json
import os
import sys
import time

# Let this script import the files in kidney_swap/ (pool.py, rings.py, ...)
THIS_FOLDER = os.path.dirname(os.path.abspath(__file__))
PROJECT_FOLDER = os.path.dirname(THIS_FOLDER)
sys.path.append(os.path.join(PROJECT_FOLDER, "kidney_swap"))

from pool import make_pool
from rings import find_rings, plan_value
from exact import ExactSolver
from ilp import IlpSolver
from sweep import run_sweep, find_crossover

# The same settings as main.py, so the page shows the same answer as the talk.
SWEEP_FAMILIES = 100
SWEEP_POOLS = 20
SWEEP_P_VALUES = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]

# The same settings as compare_solvers.py.
COMPARE_POOLS = 100
COMPARE_FAMILIES = 10
COMPARE_P_VALUES = [1.0, 0.7]

OUTPUT_PATH = os.path.join(THIS_FOLDER, "data", "results.js")


def export_sweep():
    """Run the sweep and return its rows plus the crossover p."""
    print(f"Sweep: {SWEEP_POOLS} pools of {SWEEP_FAMILIES} families (this takes a few minutes)...")
    pools = []
    for seed in range(SWEEP_POOLS):
        pools.append(make_pool(SWEEP_FAMILIES, seed))

    start_time = time.time()
    rows = run_sweep(pools, SWEEP_P_VALUES, IlpSolver())
    seconds_taken = time.time() - start_time

    crossover = find_crossover(rows)
    print(f"  done in {seconds_taken:.0f} s, crossover p = {crossover}")

    return {
        "families": SWEEP_FAMILIES,
        "pools": SWEEP_POOLS,
        "rows": rows,
        "crossover": crossover,
        "threshold": 5.0,
        "seconds": seconds_taken,
    }


def export_comparison():
    """Solve COMPARE_POOLS small pools with both solvers and return every value."""
    print(f"Comparison: {COMPARE_POOLS} pools of {COMPARE_FAMILIES} families...")
    exact_solver = ExactSolver()
    ilp_solver = IlpSolver()

    pool_results = []
    mismatches = 0
    for seed in range(COMPARE_POOLS):
        pool = make_pool(COMPARE_FAMILIES, seed)
        rings = find_rings(pool, 3)

        values = []
        pool_agrees = True
        for p in COMPARE_P_VALUES:
            exact_value = plan_value(exact_solver.solve(list(rings), p), p)
            ilp_value = plan_value(ilp_solver.solve(list(rings), p), p)
            values.append({"p": p, "exact": exact_value, "ilp": ilp_value})
            if abs(exact_value - ilp_value) > 1e-9:
                pool_agrees = False

        if not pool_agrees:
            mismatches = mismatches + 1
        pool_results.append({"seed": seed, "rings": len(rings), "values": values, "agree": pool_agrees})

    print(f"  {COMPARE_POOLS - mismatches} of {COMPARE_POOLS} pools agree")
    return {
        "families": COMPARE_FAMILIES,
        "p_values": COMPARE_P_VALUES,
        "pools": pool_results,
        "mismatches": mismatches,
    }


if __name__ == "__main__":
    results = {
        "sweep": export_sweep(),
        "comparison": export_comparison(),
        "made_at": time.strftime("%Y-%m-%d %H:%M"),
    }

    # Save it as a small JavaScript file (not plain JSON), so the page can load it
    # even when opened straight from disk with a double-click.
    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, "w") as output_file:
        output_file.write("// Made by web/export_results.py. Do not edit by hand: run the script again.\n")
        output_file.write("window.DONORBRIDGE_RESULTS = ")
        output_file.write(json.dumps(results, indent=1))
        output_file.write(";\n")
    print(f"Saved {OUTPUT_PATH}")
