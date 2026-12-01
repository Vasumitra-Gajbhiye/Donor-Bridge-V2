"""Extra result charts for the talk (issue #8: Graphs and Visuals).

The main chart (results/sweep.png, made by save_chart in sweep.py) shows how many
transplants each policy gets. This file draws the GAIN chart: how much better
3-way rings are than 2-way swaps only, in percent, with the 5% bar and the
crossover p marked. It is the one picture that answers the project's question.

Run it with:  uv run python kidney_swap/charts.py
"""

import os

import matplotlib.pyplot as plt

from pool import make_pool
from ilp import IlpSolver
from sweep import run_sweep, find_crossover

# The same settings as main.py, so the numbers on this chart match the table it prints.
P_VALUES = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]
GAIN_CHART_PATH = "results/gain.png"

# "Worth it" means at least this many percent more expected transplants than 2-way only.
WORTH_IT_THRESHOLD = 5.0

# The same colours as the lines in results/sweep.png, so each policy keeps
# its colour on every slide (orange = picked by count, green = picked by expected value).
COUNT_COLOUR = "tab:orange"
EXPECTED_COLOUR = "tab:green"
GUIDE_LINE_COLOUR = "dimgray"


def save_gain_chart(rows, path):
    """Draw the 3-way gain (in percent) against p, with the 5% bar and the crossover, and save it to path.

    rows are the dicts that run_sweep returns, ordered from p = 1.0 downwards.
    """
    # Pull one list out of the rows for each line on the chart.
    p_values = []
    gain_by_count_values = []
    gain_by_expected_values = []
    for row in rows:
        p_values.append(row["p"])
        gain_by_count_values.append(row["gain_by_count"])
        gain_by_expected_values.append(row["gain_by_expected"])

    # A wide, high-resolution picture so it is easy to read on a projector.
    plt.figure(figsize=(9, 5.5))

    # The two gain lines.
    plt.plot(p_values, gain_by_expected_values, marker="o", linewidth=2, markersize=7,
             color=EXPECTED_COLOUR, label="3-way rings, picked by expected value")
    plt.plot(p_values, gain_by_count_values, marker="o", linewidth=2, markersize=7,
             color=COUNT_COLOUR, label="3-way rings, picked by count")

    # A thin solid line at 0%: below it, 3-way rings do WORSE than 2-way swaps only.
    plt.axhline(0, color=GUIDE_LINE_COLOUR, linewidth=1)
    highest_p = max(p_values)
    plt.text(highest_p, -0.5, "0%: same as 2-way only", color=GUIDE_LINE_COLOUR, fontsize=10,
             horizontalalignment="right", verticalalignment="top")

    # A dashed line at the 5% bar: above it, 3-way rings are worth it.
    plt.axhline(WORTH_IT_THRESHOLD, color=GUIDE_LINE_COLOUR, linewidth=1, linestyle="--")
    lowest_p = min(p_values)
    plt.text(lowest_p, WORTH_IT_THRESHOLD + 0.5, f"{WORTH_IT_THRESHOLD:.0f}% bar: worth it above this line",
             color=GUIDE_LINE_COLOUR, fontsize=10, verticalalignment="bottom")

    # Mark the crossover p, where the expected-value line drops below the 5% bar.
    crossover = find_crossover(rows, WORTH_IT_THRESHOLD)
    if crossover is not None:
        plt.axvline(crossover, color=GUIDE_LINE_COLOUR, linewidth=1, linestyle=":")
        plt.plot([crossover], [WORTH_IT_THRESHOLD], marker="o", markersize=9,
                 color="black", zorder=5)
        # The label goes just above the 5% bar and to the left of the dotted line,
        # where no data line passes through it.
        plt.text(crossover - 0.01, WORTH_IT_THRESHOLD + 1.5, f"crossover p = {crossover:.2f}",
                 fontsize=11, fontweight="bold", horizontalalignment="right", verticalalignment="bottom")

    plt.xlabel("p (chance that one final test passes)", fontsize=11)
    plt.ylabel("Extra expected transplants vs 2-way only (%)", fontsize=11)
    plt.title("3-way rings stop being worth it once tests get unreliable", fontsize=13)
    plt.grid(True, color="lightgray", linewidth=0.5)
    plt.legend(loc="lower right", fontsize=10)

    plt.tight_layout()           # stop the labels from being cut off at the edges
    plt.savefig(path, dpi=150)
    plt.close()


def make_gain_chart(n_families, n_pools):
    """Make the pools, run the sweep (the same way main.py does), and save the gain chart."""
    print(f"Making {n_pools} pools of {n_families} families each...")
    pools = []
    for seed in range(n_pools):
        pools.append(make_pool(n_families, seed))

    print("Running the sweep (this can take a couple of minutes)...")
    rows = run_sweep(pools, P_VALUES, IlpSolver())

    # Print the gains so they can be checked against the chart.
    for row in rows:
        print(f"p = {row['p']:.1f}   gain by count = {row['gain_by_count']:6.1f}%   "
              f"gain by expected value = {row['gain_by_expected']:6.1f}%")

    os.makedirs("results", exist_ok=True)
    save_gain_chart(rows, GAIN_CHART_PATH)
    print(f"Chart saved to {GAIN_CHART_PATH}")


if __name__ == "__main__":
    make_gain_chart(100, 20)      # the same pools as main.py, so a couple of minutes
