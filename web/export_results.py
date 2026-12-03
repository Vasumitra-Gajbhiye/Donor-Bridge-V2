"""Run the real experiments and save the numbers for the web page.

The web app (web/, a Next.js site) can make pools and solve small ones by itself,
but the big sweep (100 families x 20 pools) needs the ILP solver, which only runs in Python.
So this script runs:
  1. the sweep from main.py (same pools, same p values, same solver), and
  2. the Exact vs ILP comparison from compare_solvers.py,
  3. who is left out (the same summary main.py prints), plus one pool family by family,
  4. the realistic-pool benchmark from compare_solvers.py and the realistic sweep from main.py,
  5. the sweep with back-ups (back-arcs) counted, from sweep.py,
  6. how long Greedy, Exact and the ILP take as pools grow, from timing.py,
  7. the night before: the demo from demo.py, and simulated nights against the formula,
and writes every number into web/data/results.json for the site to read.

Run it from the project folder:
    uv run python web/export_results.py

It takes a few minutes. Run it again whenever the code in kidney_swap/ changes,
then commit data/results.json (Vercel builds the site from what is in git).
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
from rings import find_rings, plan_value, families_left_out
from exact import ExactSolver
from ilp import IlpSolver
from sweep import run_sweep, find_crossover, run_backup_sweep, find_backup_crossover, night_before_table
from main import left_out_summary, realistic_sweep
from compare_solvers import saidman_benchmark
from demo import night_before_story
from timing import timing_table, SIZES as TIMING_SIZES, SEEDS as TIMING_SEEDS, P_FOR_TIMING, EXACT_TIME_LIMIT_SECONDS

# The same settings as main.py, so the page shows the same answer as the talk.
SWEEP_FAMILIES = 100
SWEEP_POOLS = 20
SWEEP_P_VALUES = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]

# The same settings as compare_solvers.py.
COMPARE_POOLS = 100
COMPARE_FAMILIES = 10
COMPARE_P_VALUES = [1.0, 0.7]

# The same setting as compare_solvers.py's saidman_benchmark run.
BENCHMARK_POOLS = 100

# The night-before check: random nights per pool and p, and the seed that makes them repeatable.
NIGHTS = 1000
NIGHTS_SEED = 2026
NIGHT_P_VALUES = [0.9, 0.8, 0.7, 0.6, 0.5]

OUTPUT_PATH = os.path.join(THIS_FOLDER, "data", "results.json")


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


def export_left_out():
    """Who gets no transplant: averages over the sweep's pools, and one pool in detail."""
    print(f"Left out: {SWEEP_POOLS} pools of {SWEEP_FAMILIES} families...")
    pools = []
    for seed in range(SWEEP_POOLS):
        pools.append(make_pool(SWEEP_FAMILIES, seed))
    solver = IlpSolver()
    summary = left_out_summary(pools, solver)

    # One pool (seed 0), family by family, so the page can draw one square per family.
    example_pool = pools[0]
    all_rings = find_rings(example_pool, 3)
    two_way_rings = []
    for ring in all_rings:
        if len(ring) == 2:
            two_way_rings.append(ring)

    left_out_ids = {}
    for policy, rings in [("two_way", two_way_rings), ("three_way", all_rings)]:
        plan = solver.solve(rings, 1.0)
        ids = []
        for family in families_left_out(example_pool, plan):
            ids.append(family.id)
        left_out_ids[policy] = ids

    families = []
    for family in example_pool.families:
        families.append({
            "id": family.id,
            "patient": family.patient_blood,
            "donor": family.donor_blood,
            "left_out_two_way": family.id in left_out_ids["two_way"],
            "left_out_three_way": family.id in left_out_ids["three_way"],
        })

    summary["example"] = {"seed": 0, "families": families}
    print(f"  O patients {summary['o_patients']:.1f}, O donors {summary['o_donors']:.1f}, "
          f"never matched {summary['o_shortfall']:.1f}")
    return summary


def export_realistic():
    """Realistic (Saidman-style) pools: the benchmark against the paper, and the sweep."""
    print(f"Realistic pools: benchmark on {BENCHMARK_POOLS} pools per row...")
    benchmark_rows = saidman_benchmark(BENCHMARK_POOLS)

    print(f"Realistic pools: sweep on {SWEEP_POOLS} pools of {SWEEP_FAMILIES} families...")
    rows = realistic_sweep(SWEEP_FAMILIES, SWEEP_POOLS, IlpSolver())
    crossover = find_crossover(rows)
    print(f"  crossover p = {crossover}")

    return {
        "benchmark_pools": BENCHMARK_POOLS,
        "benchmark": benchmark_rows,
        "families": SWEEP_FAMILIES,
        "pools": SWEEP_POOLS,
        "blood_mix": "India",
        "rows": rows,
        "crossover": crossover,
    }


def export_backup():
    """The sweep with back-ups counted, on the same pools as the main sweep."""
    print(f"Back-ups: {SWEEP_POOLS} pools of {SWEEP_FAMILIES} families...")
    pools = []
    for seed in range(SWEEP_POOLS):
        pools.append(make_pool(SWEEP_FAMILIES, seed))

    rows = run_backup_sweep(pools, SWEEP_P_VALUES, IlpSolver())
    crossover = find_backup_crossover(rows)
    print(f"  crossover p with back-ups = {crossover}")

    return {
        "families": SWEEP_FAMILIES,
        "pools": SWEEP_POOLS,
        "rows": rows,
        "crossover": crossover,
    }


def export_timing():
    """How long each solver takes as pools grow (the same run as timing.py)."""
    print(f"Timing: pools of {TIMING_SIZES[0]} to {TIMING_SIZES[-1]} families...")
    rows = timing_table(TIMING_SIZES, TIMING_SEEDS)
    return {
        "p": P_FOR_TIMING,
        "seeds": TIMING_SEEDS,
        "exact_time_limit_seconds": EXACT_TIME_LIMIT_SECONDS,
        "rows": rows,
    }



def export_night_before():
    """The night-before demo on the 6-family example, and simulated nights on the sweep's pools."""
    story = night_before_story()

    print(f"Night before: {NIGHTS} simulated nights per pool and p, on {SWEEP_POOLS} pools...")
    pools = []
    for seed in range(SWEEP_POOLS):
        pools.append(make_pool(SWEEP_FAMILIES, seed))
    rows = night_before_table(pools, NIGHT_P_VALUES, IlpSolver(), NIGHTS, NIGHTS_SEED)

    biggest_gap = 0.0
    for row in rows:
        biggest_gap = max(biggest_gap, abs(row["difference"]))
    print(f"  simulated vs formula: biggest gap {biggest_gap:.3f} transplants per pool")

    # JSON keys must be text, so turn {0: 155, 2: 321, ...} into a list of pairs.
    histogram = []
    for transplants in sorted(story["nights_with"]):
        histogram.append({"transplants": transplants, "nights": story["nights_with"][transplants]})
    story["nights_with"] = histogram

    return {
        "story": story,
        "families": SWEEP_FAMILIES,
        "pools": SWEEP_POOLS,
        "nights": NIGHTS,
        "rows": rows,
        "biggest_gap": biggest_gap,
    }


if __name__ == "__main__":
    results = {
        "sweep": export_sweep(),
        "comparison": export_comparison(),
        "left_out": export_left_out(),
        "realistic": export_realistic(),
        "backup": export_backup(),
        "timing": export_timing(),
        "night_before": export_night_before(),
        "made_at": time.strftime("%Y-%m-%d %H:%M"),
    }

    # Save it as JSON. The site reads it in lib/results.js. Do not edit it by hand: run this script again.
    os.makedirs(os.path.dirname(OUTPUT_PATH), exist_ok=True)
    with open(OUTPUT_PATH, "w") as output_file:
        output_file.write(json.dumps(results, indent=1))
        output_file.write("\n")
    print(f"Saved {OUTPUT_PATH}")
