"""The main experiment: should India allow 3-way kidney swaps, and up to what p?

p is the chance that one transplant's final tests pass. For each p we compare:
  - two_way:           only 2-way swaps allowed
  - three_by_count:    3-way rings allowed, plan picked by raw count (as if p were 1.0)
  - three_by_expected: 3-way rings allowed, plan picked by expected transplants at the real p
and find the p below which 3-way rings stop being worth it (gain under 5%).

It also shows who is left out: which families get no transplant under the best plan,
and how many O patients can never be matched because there are too few O donors.

Then it checks how much the answer depends on our tissue chance: it re-runs the sweep
with fewer arrows between families (sparser pools) and prints p* for each.

Then it repeats the sweep on realistic pools (make_realistic_pool in pool.py), to show
how much the answer depends on how the pools are built.

Then it counts back-ups: a 3-way ring whose hidden 2-way swap can still go ahead if
one family drops out (ring_value_with_backup in rings.py).

It also saves results/run_metadata.json (what was run, with which versions), so anyone
can reproduce our numbers, and can print a table of how the answer changes with pool size.
"""

import json
import os
import platform
import subprocess
import time
from datetime import datetime
from importlib.metadata import version

from pool import make_pool, make_realistic_pool, INDIA_BLOOD_MIX, o_donor_shortfall, TISSUE_PASS_CHANCE
from rings import find_rings, families_left_out, count_blood_pair_types, plan_value
from ilp import IlpSolver
from sweep import (run_sweep, print_table, find_crossover, save_chart, print_count_band,
                   crossover_from_gain_at_one, run_backup_sweep, find_backup_crossover)

P_VALUES = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]
CHART_PATH = "results/sweep.png"
METADATA_PATH = "results/run_metadata.json"

# Arrow chances for the sensitivity table. 0.89 is our usual model. Lower values mean
# fewer arrows, like a pool where many patients are highly sensitised.
ARROW_PASS_CHANCES = [0.89, 0.7, 0.5]

# Pool sizes for the pool-size table: one hospital (10, 20), a big city (50),
# our main experiment (100) and a national pool (200).
# Small pools vary a lot from seed to seed, so we need many of them for a steady average.
# Bigger pools are slower to solve (about 5 to 9 seconds each at 200 families), so we use fewer of them.
POOL_SIZES = [10, 20, 50, 100, 200]
POOLS_PER_SIZE = {10: 1000, 20: 1000, 50: 500, 100: 100, 200: 20}


def arrow_share(pool):
    """Return the share (0 to 1) of all possible arrows i -> j that exist in this pool.

    "All possible" means every ordered pair of two different families.
    The usual pool has about 25%. Real UK pools have about 7 to 10%.
    """
    number_of_families = len(pool.families)
    possible_arrows = number_of_families * (number_of_families - 1)
    if possible_arrows == 0:
        return 0.0
    return len(pool.arrows) / possible_arrows


def tissue_sensitivity_table(arrow_pass_chances, n_families, n_pools):
    """Re-run the whole experiment once for each arrow chance and print one line each.

    Only the arrows change: the families in each pool stay the same, because
    make_pool keeps "who joins" and "which arrows exist" as two separate chances.
    So any change in p* comes from how dense the compatibility graph is.

    Returns a list with one dict per arrow chance:
    arrow_pass_chance, arrow_share, two_way, three_way, gain, crossover.
    two_way, three_way and gain are at p = 1.0. crossover is None if the gain
    never drops below 5% at the p values we try.
    """
    results = []

    for arrow_pass_chance in arrow_pass_chances:
        # Same seeds as the main experiment, only the arrow chance is different.
        pools = []
        for seed in range(n_pools):
            pools.append(make_pool(n_families, seed, arrow_pass_chance))

        # Average arrow share over the pools, to show how sparse they are.
        total_share = 0.0
        for pool in pools:
            total_share = total_share + arrow_share(pool)
        average_share = total_share / n_pools

        rows = run_sweep(pools, P_VALUES, IlpSolver())

        # rows[0] is p = 1.0, because P_VALUES starts at 1.0.
        first_row = rows[0]
        result = {
            "arrow_pass_chance": arrow_pass_chance,
            "arrow_share": average_share,
            "two_way": first_row["two_way"],
            "three_way": first_row["three_by_expected"],
            "gain": first_row["gain_by_expected"],
            "crossover": find_crossover(rows),
        }
        results.append(result)

    # Print the table.
    print("arrow chance   arrows exist   2-way at p=1   3-way at p=1   gain at p=1   p* (gain < 5%)")
    for result in results:
        if result["crossover"] is None:
            crossover_text = f"below {P_VALUES[-1]}"
        else:
            crossover_text = f"{result['crossover']:.3f}"
        print(f"{result['arrow_pass_chance']:12.2f}   "
              f"{result['arrow_share'] * 100:11.1f}%   "
              f"{result['two_way']:12.2f}   "
              f"{result['three_way']:12.2f}   "
              f"{result['gain']:10.1f}%   "
              f"{crossover_text:>14}")

    return results


def count_o_patients_with_non_o_donors(families):
    """Count the families whose patient is O but whose donor is not O.

    These are the hardest families to help: their donor is wanted by few patients,
    and their O patient can only take a kidney from an O donor.
    """
    total = 0
    for family in families:
        if family.patient_blood == "O" and family.donor_blood != "O":
            total = total + 1
    return total


def left_out_summary(pools, solver):
    """Work out, on average per pool, who gets no transplant.

    We use the best plan at p = 1.0 (the most families matched), once with only
    2-way swaps and once with 3-way rings allowed. Every number is an average per pool.
    Returns a dict, so main() can print it and web/export_results.py can save it.
    """
    totals = {
        "families": 0,
        "o_patients": 0,
        "o_donors": 0,
        "o_shortfall": 0,
    }
    # One small dict of totals for each policy.
    policy_totals = {}
    for policy in ["two_way", "three_way"]:
        policy_totals[policy] = {
            "left_out": 0,
            "left_out_o_patients": 0,
            "left_out_o_with_non_o_donor": 0,
            "pair_types": {},
        }

    for pool in pools:
        # Count the O patients and O donors in this pool.
        for family in pool.families:
            totals["families"] = totals["families"] + 1
            if family.patient_blood == "O":
                totals["o_patients"] = totals["o_patients"] + 1
            if family.donor_blood == "O":
                totals["o_donors"] = totals["o_donors"] + 1
        totals["o_shortfall"] = totals["o_shortfall"] + o_donor_shortfall(pool)

        # The rings for each policy: 2-way swaps only, or 2-way swaps and 3-way rings.
        all_rings = find_rings(pool, 3)
        two_way_rings = []
        for ring in all_rings:
            if len(ring) == 2:
                two_way_rings.append(ring)
        rings_for_policy = {"two_way": two_way_rings, "three_way": all_rings}

        for policy in ["two_way", "three_way"]:
            plan = solver.solve(rings_for_policy[policy], 1.0)
            left_out = families_left_out(pool, plan)
            one_policy = policy_totals[policy]

            one_policy["left_out"] = one_policy["left_out"] + len(left_out)
            for family in left_out:
                if family.patient_blood == "O":
                    one_policy["left_out_o_patients"] = one_policy["left_out_o_patients"] + 1
            one_policy["left_out_o_with_non_o_donor"] = (
                one_policy["left_out_o_with_non_o_donor"] + count_o_patients_with_non_o_donors(left_out)
            )

            # Add this pool's pair-type counts to the running totals.
            pair_counts = count_blood_pair_types(left_out)
            for pair_type in pair_counts:
                if pair_type in one_policy["pair_types"]:
                    one_policy["pair_types"][pair_type] = one_policy["pair_types"][pair_type] + pair_counts[pair_type]
                else:
                    one_policy["pair_types"][pair_type] = pair_counts[pair_type]

    # Turn the totals into averages per pool.
    n_pools = len(pools)
    summary = {"pools": n_pools}
    for key in totals:
        summary[key] = totals[key] / n_pools

    for policy in ["two_way", "three_way"]:
        one_policy = policy_totals[policy]
        averages = {}
        averages["left_out"] = one_policy["left_out"] / n_pools
        averages["left_out_o_patients"] = one_policy["left_out_o_patients"] / n_pools
        averages["left_out_o_with_non_o_donor"] = one_policy["left_out_o_with_non_o_donor"] / n_pools
        averages["o_patients_matched"] = summary["o_patients"] - averages["left_out_o_patients"]

        # What share of the left-out families are O patients with non-O donors (in percent)?
        if one_policy["left_out"] > 0:
            averages["o_with_non_o_donor_share"] = (
                100 * one_policy["left_out_o_with_non_o_donor"] / one_policy["left_out"]
            )
        else:
            averages["o_with_non_o_donor_share"] = 0.0

        average_pair_types = {}
        for pair_type in one_policy["pair_types"]:
            average_pair_types[pair_type] = one_policy["pair_types"][pair_type] / n_pools
        averages["pair_types"] = average_pair_types

        summary[policy] = averages

    return summary


def print_left_out(summary):
    """Print the left-out summary as a few plain lines."""
    print("WHO IS LEFT OUT (best plan at p = 1.0, average per pool)")
    print(f"  O patients: {summary['o_patients']:.1f}   O donors: {summary['o_donors']:.1f}")
    print(f"  O patients who can never be matched, under any plan: {summary['o_shortfall']:.1f}")
    for policy, name in [("two_way", "2-way only"), ("three_way", "3-way allowed")]:
        averages = summary[policy]
        print(f"  {name:<14} left out: {averages['left_out']:5.1f}   "
              f"O patients matched: {averages['o_patients_matched']:4.1f}   "
              f"O patient + non-O donor: {averages['o_with_non_o_donor_share']:4.1f}% of those left out")


def realistic_sweep(n_families, n_pools, solver):
    """Run the sweep on realistic pools (make_realistic_pool) instead of make_pool pools.

    In these pools some patients are highly sensitised and very hard to match, as in
    real programmes. compare_solvers.saidman_benchmark shows they match a published study.
    We use the Indian blood mix and the same seeds 0, 1, 2, ... as the main sweep.
    Returns the rows from run_sweep, so main() can print them and web/export_results.py can save them.
    """
    realistic_pools = []
    for seed in range(n_pools):
        realistic_pools.append(make_realistic_pool(n_families, seed, INDIA_BLOOD_MIX))
    return run_sweep(realistic_pools, P_VALUES, solver)


def pool_size_table(sizes, pools_per_size):
    """For each pool size, print 2-way and 3-way transplants at p = 1, the gain, and p* from the formula.

    sizes is a list like [10, 20, 50, 100, 200].
    pools_per_size is a dict: for each size, how many pools to make (seeds 0, 1, 2, ...).
    Returns one row (a dict) per size, in the same order as sizes.

    We only need to solve at p = 1, because the 3-way gain follows a straight line
    (see crossover_from_gain_at_one in sweep.py). That makes this table quick to run.
    """
    solver = IlpSolver()
    rows = []

    print(" families   pools   2-way   3-way   2-way per 100   3-way per 100     gain      p*")

    for n in sizes:
        number_of_pools = pools_per_size[n]
        two_way_total = 0.0
        three_way_total = 0.0

        for seed in range(number_of_pools):
            pool = make_pool(n, seed)
            rings = find_rings(pool, 3)

            # Keep only the 2-way swaps, for the "2-way only" policy.
            two_way_rings = []
            for ring in rings:
                if len(ring) == 2:
                    two_way_rings.append(ring)

            two_way_plan = solver.solve(two_way_rings, 1.0)
            three_way_plan = solver.solve(rings, 1.0)

            two_way_total = two_way_total + plan_value(two_way_plan, 1.0)
            three_way_total = three_way_total + plan_value(three_way_plan, 1.0)

        two_way = two_way_total / number_of_pools
        three_way = three_way_total / number_of_pools

        # Transplants per 100 families, so pools of different sizes can be compared fairly.
        two_way_per_100 = two_way / n * 100
        three_way_per_100 = three_way / n * 100

        # Same gain formula as run_sweep. If 2-way gets nothing we cannot divide by it.
        if two_way == 0:
            gain = 0
        else:
            gain = (three_way - two_way) / two_way * 100

        crossover = crossover_from_gain_at_one(gain)
        if crossover is None:
            crossover_text = "never"
        else:
            crossover_text = f"{crossover:.3f}"

        print(f"{n:9d}   {number_of_pools:5d}   {two_way:5.1f}   {three_way:5.1f}   "
              f"{two_way_per_100:13.1f}   {three_way_per_100:13.1f}   {gain:5.1f}%   {crossover_text:>5}")

        row = {
            "n_families": n,
            "n_pools": number_of_pools,
            "two_way": two_way,
            "three_way": three_way,
            "two_way_per_100": two_way_per_100,
            "three_way_per_100": three_way_per_100,
            "gain_at_one": gain,
            "crossover_p": crossover,
        }
        rows.append(row)

    return rows


def get_git_commit():
    """Return the git commit our code is at, and whether there are uncommitted changes.

    Returns a pair: (commit, has_uncommitted_changes).
    If git is not installed or this is not a git folder, the commit is "unknown".
    """
    # Run git in the folder this file is in, so it works whatever folder we were started from.
    this_folder = os.path.dirname(os.path.abspath(__file__))

    try:
        commit_result = subprocess.run(["git", "rev-parse", "HEAD"],
                                       cwd=this_folder, capture_output=True, text=True)
        status_result = subprocess.run(["git", "status", "--porcelain"],
                                       cwd=this_folder, capture_output=True, text=True)
    except FileNotFoundError:
        # git is not installed on this computer.
        return "unknown", None

    if commit_result.returncode != 0:
        # git is installed, but this folder is not part of a git repository.
        return "unknown", None

    commit = commit_result.stdout.strip()
    # "git status --porcelain" prints one line per changed file, and nothing if everything is committed.
    has_uncommitted_changes = status_result.stdout.strip() != ""
    return commit, has_uncommitted_changes


def save_run_metadata(path, n_families, n_pools, seconds_taken, rows, crossover):
    """Save everything needed to reproduce this run to a JSON file at path.

    That is: the seeds, the pool size, the p values, the git commit, the Python and
    library versions, the date, how long it took, and the results themselves.
    """
    commit, has_uncommitted_changes = get_git_commit()

    # The seeds are 0, 1, 2, ... n_pools - 1 (see step 1 of main).
    seeds = []
    for seed in range(n_pools):
        seeds.append(seed)

    metadata = {
        "command": f"uv run python kidney_swap/main.py   (main({n_families}, {n_pools}))",
        "n_families": n_families,
        "n_pools": n_pools,
        "seeds": seeds,
        "p_values": P_VALUES,
        "threshold_percent": 5.0,
        "git_commit": commit,
        "git_has_uncommitted_changes": has_uncommitted_changes,
        "python_version": platform.python_version(),
        "pulp_version": version("pulp"),
        "highspy_version": version("highspy"),
        "date": datetime.now().isoformat(timespec="seconds"),
        "seconds_taken": round(seconds_taken, 1),
        "crossover_p": crossover,
        "rows": rows,
    }

    # indent=2 puts each item on its own line, so the file is easy to read.
    with open(path, "w") as file:
        json.dump(metadata, file, indent=2)


def print_backup_table(rows):
    """Print one line per p: 2-way only, 3-way with back-ups, and the gain (in percent)."""
    print("   p    two_way   3way_with_backup   gain_with_backup")
    for row in rows:
        print(f"{row['p']:4.1f}   "
              f"{row['two_way']:8.2f}   "
              f"{row['three_with_backup']:16.2f}   "
              f"{row['gain_with_backup']:15.1f}%")


def main(n_families, n_pools):
    start_time = time.time()

    # 1. Make the random pools. Seed 0, 1, 2, ... so every run gives the same pools.
    print(f"Making {n_pools} pools of {n_families} families each...")
    pools = []
    for seed in range(n_pools):
        pools.append(make_pool(n_families, seed))

    # 2. Run the sweep: for every p, the average transplants under each policy.
    print("Running the sweep (this can take a minute)...")
    print()
    rows = run_sweep(pools, P_VALUES, IlpSolver())

    # 3. Show the results as a table.
    print_table(rows)
    print()
    print_count_band(rows)
    print()

    # 4. The headline answer.
    crossover = find_crossover(rows)
    if crossover is None:
        print(f"ANSWER: 3-way rings add at least 5% more expected transplants at every p we tried "
              f"(down to p = {P_VALUES[-1]}).")
    else:
        print(f"ANSWER: 3-way rings are worth it (5% or more extra expected transplants) "
              f"only while p is above about {crossover:.2f}.")

    # 4b. A quick cross-check: the formula from the gain at p = 1.
    gain_at_one = rows[0]["gain_by_expected"]     # rows start at p = 1.0
    formula_p = crossover_from_gain_at_one(gain_at_one)
    if formula_p is not None:
        print(f"Formula check: p* = 2/3 + 5 / (3 x {gain_at_one:.2f}) = {formula_p:.4f}")
    print("For the binary search and the range over 10 batches, run p_star_checks.py (slow: about half an hour).")
    print()

    # 5. Who is left out, and why (mostly O patients: there are too few O donors).
    print()
    print_left_out(left_out_summary(pools, IlpSolver()))
    print()

    # 6. Save the chart.
    os.makedirs("results", exist_ok=True)
    save_chart(rows, CHART_PATH)
    print(f"Chart saved to {CHART_PATH}")

    # 7. How much does the answer depend on our tissue chance?
    # Same families, but fewer arrows between them (sparser pools).
    print()
    print(f"Tissue sensitivity: same families, arrow chance changed "
          f"(usual model: {TISSUE_PASS_CHANCE})...")
    tissue_sensitivity_table(ARROW_PASS_CHANCES, n_families, n_pools)
    print("The sparser the pool (fewer arrows), the more 3-way rings are worth, "
          "so p* goes down.")

    # 8. The same sweep on realistic pools, where some patients are very hard to match.
    print()
    print(f"Running the same sweep on {n_pools} realistic (Saidman-style, Indian blood mix) pools...")
    print()
    realistic_rows = realistic_sweep(n_families, n_pools, IlpSolver())
    print_table(realistic_rows)
    print()

    realistic_crossover = find_crossover(realistic_rows)
    if realistic_crossover is None:
        print(f"REALISTIC POOLS: 3-way rings add at least 5% at every p we tried "
              f"(down to p = {P_VALUES[-1]}).")
    else:
        print(f"REALISTIC POOLS: 3-way rings are worth it only while p is above about "
              f"{realistic_crossover:.2f}.")

    # 9. Save what we ran (seeds, versions, git commit, ...) so the headline numbers can be reproduced.
    seconds_taken = time.time() - start_time
    save_run_metadata(METADATA_PATH, n_families, n_pools, seconds_taken, rows, crossover)
    print()
    print(f"Run details saved to {METADATA_PATH} (took {seconds_taken:.0f} s)")

    # 10. Back-ups: a 3-way ring often hides a 2-way swap that can go ahead if the ring fails.
    # Only the 3-way side gets this second chance, so it flatters 3-way rings (an extra column).
    print()
    print("Running the sweep again, counting each 3-way ring's back-up swap...")
    print()
    backup_rows = run_backup_sweep(pools, P_VALUES, IlpSolver())
    print_backup_table(backup_rows)
    print()

    backup_crossover = find_backup_crossover(backup_rows)
    if backup_crossover is None:
        print(f"WITH BACK-UPS: 3-way rings add at least 5% at every p we tried "
              f"(down to p = {P_VALUES[-1]}).")
    else:
        print(f"WITH BACK-UPS: 3-way rings are worth it only while p is above about "
              f"{backup_crossover:.2f}.")


if __name__ == "__main__":
    main(100, 20)      # about a minute or two

    # How does the answer change with pool size? (one hospital -> national pool)
    # This takes about 6 minutes, mostly the 200-family pools. Comment these lines out
    # if you only want the headline answer above.
    print()
    print("How the answer changes with pool size (all tests pass, p = 1; p* from the formula):")
    pool_size_table(POOL_SIZES, POOLS_PER_SIZE)
