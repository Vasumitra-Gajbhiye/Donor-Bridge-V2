"""Big-O meets reality: how long does each solver take as the pool gets bigger?

For each pool size we time the three solvers on the same rings:
  - GreedySolver: sort the rings, then one pass. Very fast, but not always the best plan.
  - ExactSolver:  tries take/skip for every ring. Always the best plan, but the work explodes.
  - IlpSolver:    hands the problem to the HiGHS library. Always the best plan, and fast enough.

The chart (results/timing.png) shows in one picture why the real runs use the ILP.
"""

import os
import time

import matplotlib.pyplot as plt

from pool import make_pool
from rings import find_rings
from greedy import GreedySolver
from exact import ExactSolver
from ilp import IlpSolver

SIZES = [10, 15, 20, 25, 30, 40, 50, 75, 100]
SEEDS = [0, 1, 2, 3, 4]
P_FOR_TIMING = 0.8
CHART_PATH = "results/timing.png"

# Exact is only tried on pools up to this size. On bigger pools one solve can run for
# many minutes (the work roughly multiplies with every extra ring), and Python cannot
# stop a solve halfway, so we never start one we know will not finish.
EXACT_MAX_FAMILIES = 20

# Also, once one Exact solve takes longer than this, we stop trying Exact on bigger pools.
EXACT_TIME_LIMIT_SECONDS = 10


def time_solver(solver, rings, p):
    """Run solver.solve once and return how many seconds it took."""
    start = time.perf_counter()
    solver.solve(list(rings), p)
    end = time.perf_counter()
    return end - start


def middle_value(numbers):
    """Return the median: sort the numbers and take the one in the middle."""
    numbers_in_order = sorted(numbers)
    middle_index = len(numbers_in_order) // 2
    if len(numbers_in_order) % 2 == 1:
        return numbers_in_order[middle_index]
    # An even count has two middle numbers: take the average of the two.
    return (numbers_in_order[middle_index - 1] + numbers_in_order[middle_index]) / 2


def timing_table(sizes, seeds):
    """Time every solver on every pool size. Returns one row (a dict) per size.

    Each row has: families, rings (median), greedy_ms, exact_ms, ilp_ms (medians over the seeds).
    exact_ms is None when Exact was not tried (it had already been too slow on a smaller pool),
    or the text "too deep" when Python ran out of room for Exact's recursion.
    """
    greedy_solver = GreedySolver()
    exact_solver = ExactSolver()
    ilp_solver = IlpSolver()

    # Becomes False after the first Exact solve that takes longer than the limit.
    still_trying_exact = True

    rows = []
    for size in sizes:
        print(f"Timing pools of {size} families...")
        ring_counts = []
        greedy_times = []
        exact_times = []
        ilp_times = []
        exact_too_deep = False

        for seed in seeds:
            pool = make_pool(size, seed)
            rings = find_rings(pool, 3)
            ring_counts.append(len(rings))

            greedy_times.append(time_solver(greedy_solver, rings, P_FOR_TIMING))
            ilp_times.append(time_solver(ilp_solver, rings, P_FOR_TIMING))

            if still_trying_exact and size <= EXACT_MAX_FAMILIES:
                try:
                    exact_seconds = time_solver(exact_solver, rings, P_FOR_TIMING)
                    exact_times.append(exact_seconds)
                    if exact_seconds > EXACT_TIME_LIMIT_SECONDS:
                        print(f"  Exact took {exact_seconds:.1f} s: not trying it on bigger pools.")
                        still_trying_exact = False
                except RecursionError:
                    # Exact calls itself once per ring. With thousands of rings, Python says "too deep".
                    print("  Exact: RecursionError (too many rings for Python's call limit).")
                    exact_too_deep = True
                    still_trying_exact = False

        # Work out the Exact column for this size.
        if exact_too_deep:
            exact_ms = "too deep"
        elif len(exact_times) == len(seeds):
            exact_ms = middle_value(exact_times) * 1000
        elif len(exact_times) > 0:
            # Exact got too slow partway through this size, so only some seeds finished.
            # The median of the finished ones would look too fast, so we report the slowest one.
            exact_ms = max(exact_times) * 1000
        else:
            exact_ms = None

        row = {
            "families": size,
            "rings": middle_value(ring_counts),
            "greedy_ms": middle_value(greedy_times) * 1000,
            "exact_ms": exact_ms,
            "ilp_ms": middle_value(ilp_times) * 1000,
        }
        rows.append(row)

    return rows


def print_timing_table(rows):
    """Print one line per pool size, in milliseconds."""
    print(" families   rings   greedy ms     exact ms       ilp ms")
    for row in rows:
        if row["exact_ms"] is None:
            exact_text = "not tried"
        elif row["exact_ms"] == "too deep":
            exact_text = "too deep"
        else:
            exact_text = f"{row['exact_ms']:.1f}"
        print(f"{row['families']:9d} {row['rings']:7.0f} {row['greedy_ms']:11.2f} {exact_text:>12} {row['ilp_ms']:12.1f}")


def save_timing_chart(rows, path):
    """Draw milliseconds against pool size for the three solvers, and save the picture."""
    families = []
    greedy_values = []
    ilp_values = []
    exact_families = []
    exact_values = []
    for row in rows:
        families.append(row["families"])
        greedy_values.append(row["greedy_ms"])
        ilp_values.append(row["ilp_ms"])
        # Exact only gets a point where it actually finished.
        if row["exact_ms"] is not None and row["exact_ms"] != "too deep":
            exact_families.append(row["families"])
            exact_values.append(row["exact_ms"])

    plt.plot(families, greedy_values, marker="o", label="Greedy (sort + one pass)")
    plt.plot(exact_families, exact_values, marker="o", label="Exact (take/skip recursion)")
    plt.plot(families, ilp_values, marker="o", label="ILP (HiGHS)")

    # A log scale: each grid line is 10 times the one below, so tiny and huge times both fit.
    plt.yscale("log")
    plt.xlabel("Families in the pool")
    plt.ylabel("Milliseconds per solve (log scale)")
    plt.title("Big-O meets reality")
    plt.legend()

    plt.savefig(path)
    plt.close()


if __name__ == "__main__":
    timing_rows = timing_table(SIZES, SEEDS)
    print()
    print_timing_table(timing_rows)
    os.makedirs("results", exist_ok=True)
    save_timing_chart(timing_rows, CHART_PATH)
    print(f"Chart saved to {CHART_PATH}")
