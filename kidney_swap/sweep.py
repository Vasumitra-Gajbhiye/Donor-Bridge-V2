"""The sweep: run the experiment for many values of p and find where 3-way rings stop being worth it."""

import random

import matplotlib.pyplot as plt

from rings import find_rings, plan_value, plan_value_with_backup


def find_crossover(rows, threshold=5.0):
    """Return the p where the 3-way gain first drops below threshold (in percent).

    rows are ordered from p = 1.0 downwards. Each row is a dict with at least
    "p" and "gain_by_expected".
    Returns None if the gain never drops below the threshold.
    """
    # Guard: the rows must go from the highest p down (1.0, 0.9, ...), or the line below means nothing.
    for index in range(1, len(rows)):
        if rows[index]["p"] >= rows[index - 1]["p"]:
            raise ValueError("find_crossover needs rows ordered from the highest p to the lowest.")

    for index in range(len(rows)):
        row = rows[index]

        if row["gain_by_expected"] < threshold:
            # This is the first row where the gain is too small.

            # If it is the very first row, there is no earlier row to draw a line from.
            if index == 0:
                return row["p"]

            # Otherwise the crossover is between the row before and this row.
            row_before = rows[index - 1]
            p_before = row_before["p"]                    # higher p, gain was still big enough
            gain_before = row_before["gain_by_expected"]
            p_after = row["p"]                            # lower p, gain is too small
            gain_after = row["gain_by_expected"]

            # Draw a straight line between the two points and find where it hits the threshold.
            fraction_of_the_way = (threshold - gain_after) / (gain_before - gain_after)
            crossover_p = p_after + (p_before - p_after) * fraction_of_the_way
            return crossover_p

    # No row was below the threshold.
    return None


def print_table(rows):
    """Print one line per row: p, the three averages, and the two gains (in percent)."""
    # Header line, so every column has a label.
    print("   p    two_way   3way_by_count   3way_by_expected   gain_by_count   gain_by_expected")

    for row in rows:
        # The numbers after the colon set the width and the decimals, so the columns line up.
        print(f"{row['p']:4.1f}   "
              f"{row['two_way']:8.2f}   "
              f"{row['three_by_count']:13.2f}   "
              f"{row['three_by_expected']:16.2f}   "
              f"{row['gain_by_count']:12.1f}%   "
              f"{row['gain_by_expected']:15.1f}%")


def save_chart(rows, path):
    """Draw the three lines (average transplants against p) and save the picture to path."""
    # Pull one list out of the rows for each line on the chart.
    p_values = []
    two_way_values = []
    three_by_count_values = []
    three_by_expected_values = []
    for row in rows:
        p_values.append(row["p"])
        two_way_values.append(row["two_way"])
        three_by_count_values.append(row["three_by_count"])
        three_by_expected_values.append(row["three_by_expected"])

    plt.plot(p_values, two_way_values, marker="o", label="2-way swaps only")
    plt.plot(p_values, three_by_count_values, marker="o", label="3-way rings, picked by count")
    plt.plot(p_values, three_by_expected_values, marker="o", label="3-way rings, picked by expected value")

    plt.xlabel("p (chance that one final test passes)")
    plt.ylabel("Average expected transplants per pool")
    plt.title("Are 3-way kidney rings worth it?")
    plt.legend()

    plt.savefig(path)
    plt.close()


def run_sweep(pools, p_values, solver):
    """Run the experiment for every p in p_values and return one row (a dict) per p.

    Each row has: p, two_way, three_by_count, three_by_expected, gain_by_count, gain_by_expected.
    The three totals are averages over all the pools. The gains are in percent.
    """
    # Guard: with no pools we would divide by zero when we take the averages below.
    if len(pools) == 0:
        raise ValueError("run_sweep needs at least one pool, but it was given none.")

    # Running totals, one number per p. We add each pool's score to these.
    two_way_totals = {}
    three_by_count_totals = {}
    three_by_expected_totals = {}
    for p in p_values:
        two_way_totals[p] = 0.0
        three_by_count_totals[p] = 0.0
        three_by_expected_totals[p] = 0.0

    # The count plan with a STATED tie rule (only if the solver has solve_by_count, like IlpSolver).
    # hasattr(x, "name") asks: does x have something called name?
    has_tie_rules = hasattr(solver, "solve_by_count")
    count_two_way_ties_totals = {}
    count_three_way_ties_totals = {}
    for p in p_values:
        count_two_way_ties_totals[p] = 0.0
        count_three_way_ties_totals[p] = 0.0

    for pool in pools:
        # Find every ring once per pool. The rings do not depend on p.
        rings = find_rings(pool, 3)

        # Keep only the 2-way swaps, for the "2-way only" policy.
        two_way_rings = []
        for ring in rings:
            if len(ring) == 2:
                two_way_rings.append(ring)

        # The count plan is PICKED as if p were 1.0 (raw count), so it is the same for every p.
        # It is still SCORED with the real p below.
        count_plan = solver.solve(rings, 1.0)

        # The same count plan, but with the tie rule chosen by us instead of by HiGHS.
        if has_tie_rules:
            count_plan_two_way_ties = solver.solve_by_count(rings, "two_way")
            count_plan_three_way_ties = solver.solve_by_count(rings, "three_way")

        # The best 2-way plan is also the same for every p, so we solve it only once per pool.
        # Why: every 2-way swap is worth the same (2 * p * p), so the best plan is simply
        # "as many swaps as possible", whatever p is. Solving it again for each p would give
        # a plan with the same value, so it would only be repeated work.
        two_way_plan = solver.solve(two_way_rings, 1.0)

        for p in p_values:
            # Only the expected-value plan really changes with p, so only it is solved inside the loop.
            expected_plan = solver.solve(rings, p)

            two_way_totals[p] = two_way_totals[p] + plan_value(two_way_plan, p)
            three_by_count_totals[p] = three_by_count_totals[p] + plan_value(count_plan, p)
            three_by_expected_totals[p] = three_by_expected_totals[p] + plan_value(expected_plan, p)

            if has_tie_rules:
                count_two_way_ties_totals[p] = count_two_way_ties_totals[p] + plan_value(count_plan_two_way_ties, p)
                count_three_way_ties_totals[p] = count_three_way_ties_totals[p] + plan_value(count_plan_three_way_ties, p)

    # Turn the totals into averages and gains, one row per p, in the same order as p_values.
    number_of_pools = len(pools)
    rows = []
    for p in p_values:
        two_way = two_way_totals[p] / number_of_pools
        three_by_count = three_by_count_totals[p] / number_of_pools
        three_by_expected = three_by_expected_totals[p] / number_of_pools

        # Gain = how much more the 3-way plan gets than 2-way only, as a percent of 2-way only.
        # If 2-way only gets nothing we cannot divide by it, so the gain is 0.
        if two_way == 0:
            gain_by_count = 0
            gain_by_expected = 0
        else:
            gain_by_count = (three_by_count - two_way) / two_way * 100
            gain_by_expected = (three_by_expected - two_way) / two_way * 100

        row = {
            "p": p,
            "two_way": two_way,
            "three_by_count": three_by_count,
            "three_by_expected": three_by_expected,
            "gain_by_count": gain_by_count,
            "gain_by_expected": gain_by_expected,
        }

        # Extra columns: the count plan under each stated tie rule (the "band" the tie rule creates).
        if has_tie_rules:
            three_by_count_two_way_ties = count_two_way_ties_totals[p] / number_of_pools
            three_by_count_three_way_ties = count_three_way_ties_totals[p] / number_of_pools
            row["three_by_count_two_way_ties"] = three_by_count_two_way_ties
            row["three_by_count_three_way_ties"] = three_by_count_three_way_ties
            if two_way == 0:
                row["gain_by_count_two_way_ties"] = 0
                row["gain_by_count_three_way_ties"] = 0
            else:
                row["gain_by_count_two_way_ties"] = (three_by_count_two_way_ties - two_way) / two_way * 100
                row["gain_by_count_three_way_ties"] = (three_by_count_three_way_ties - two_way) / two_way * 100

        rows.append(row)

    return rows


def gain_at(pools, p, solver):
    """Return the failure-aware gain (in percent) of 3-way rings over 2-way only, at one value of p.

    It is the same sum as one column of run_sweep, for a single p.
    """
    two_way_total = 0.0
    expected_total = 0.0
    for pool in pools:
        rings = find_rings(pool, 3)
        two_way_rings = []
        for ring in rings:
            if len(ring) == 2:
                two_way_rings.append(ring)
        two_way_total = two_way_total + plan_value(solver.solve(two_way_rings, p), p)
        expected_total = expected_total + plan_value(solver.solve(rings, p), p)

    if two_way_total == 0:
        return 0.0
    return (expected_total - two_way_total) / two_way_total * 100


def find_crossover_by_binary_search(pools, solver, threshold=5.0, low=0.5, high=1.0, steps=9):
    """Find p* by binary search: the smallest p where the gain is still at least threshold.

    This works because the gain never goes down as p goes up (higher p, rings fail less).
    Like guessing a number: test the middle, keep the half that holds the answer, repeat.
    After `steps` halvings the answer is inside a gap of (high - low) / 2**steps.
    Returns None if even p = high does not reach the threshold.
    """
    if gain_at(pools, high, solver) < threshold:
        return None
    if gain_at(pools, low, solver) >= threshold:
        return low

    for step in range(steps):
        middle = (low + high) / 2
        if gain_at(pools, middle, solver) >= threshold:
            high = middle      # middle is good enough, so p* is at middle or below
        else:
            low = middle       # middle is too low, so p* is above middle
    return high


def crossover_from_gain_at_one(gain_at_one_percent, threshold=5.0):
    """Work out p* from one number: the gain at p = 1.

    Every useful 3-way ring swaps out one 2-way swap and adds one more family,
    so the gain is gain_at_one * (3p - 2) for p above 2/3 (and 0 below).
    Setting that equal to threshold gives p* = 2/3 + threshold / (3 * gain_at_one).
    Returns None if 3-way rings never clear the bar, even when every test passes.
    """
    if gain_at_one_percent <= threshold:
        return None
    return 2 / 3 + threshold / (3 * gain_at_one_percent)


def print_count_band(rows):
    """Print how much the by-count gain depends on the tie rule, one line per p."""
    if "gain_by_count_two_way_ties" not in rows[0]:
        return
    print("By-count gain depends on how ties are broken:")
    print("   p    fewest 3-way (UK rule)   HiGHS's own choice   most 3-way")
    for row in rows:
        print(f"{row['p']:4.1f}   "
              f"{row['gain_by_count_two_way_ties']:21.1f}%   "
              f"{row['gain_by_count']:17.1f}%   "
              f"{row['gain_by_count_three_way_ties']:9.1f}%")


def run_backup_sweep(pools, p_values, solver):
    """Like run_sweep, but the 3-way plan is picked and scored WITH back-ups (back-arcs).

    solver must have solve_with_backup (IlpSolver does).
    Returns one row per p with: p, two_way, three_with_backup, gain_with_backup (percent).

    Careful when presenting this: only the 3-way side gets a back-up. The 2-way swaps get no
    second chance, so this comparison flatters 3-way rings. It is an extra column, not the headline.
    """
    two_way_totals = {}
    three_with_backup_totals = {}
    for p in p_values:
        two_way_totals[p] = 0.0
        three_with_backup_totals[p] = 0.0

    for pool in pools:
        rings = find_rings(pool, 3)

        two_way_rings = []
        for ring in rings:
            if len(ring) == 2:
                two_way_rings.append(ring)

        for p in p_values:
            two_way_plan = solver.solve(two_way_rings, p)
            backup_plan = solver.solve_with_backup(rings, p, pool.arrows)

            two_way_totals[p] = two_way_totals[p] + plan_value(two_way_plan, p)
            three_with_backup_totals[p] = three_with_backup_totals[p] + plan_value_with_backup(backup_plan, p, pool.arrows)

    number_of_pools = len(pools)
    rows = []
    for p in p_values:
        two_way = two_way_totals[p] / number_of_pools
        three_with_backup = three_with_backup_totals[p] / number_of_pools

        if two_way == 0:
            gain_with_backup = 0
        else:
            gain_with_backup = (three_with_backup - two_way) / two_way * 100

        row = {
            "p": p,
            "two_way": two_way,
            "three_with_backup": three_with_backup,
            "gain_with_backup": gain_with_backup,
        }
        rows.append(row)

    return rows


def find_backup_crossover(rows, threshold=5.0):
    """find_crossover, but for the rows from run_backup_sweep (it reads "gain_with_backup").

    find_crossover reads the key "gain_by_expected", so we make copies of the rows
    that carry the back-up gain under that name, and hand them over.
    Returns None if the gain never drops below the threshold.
    """
    renamed_rows = []
    for row in rows:
        renamed_rows.append({"p": row["p"], "gain_by_expected": row["gain_with_backup"]})
    return find_crossover(renamed_rows, threshold)


# ---- The night before (upgrade B6) ----
# Our formula says a ring of k families is worth k * p ** k on average. Here we check that by
# simply playing out many "nights before surgery": every arrow in the plan gets its final test,
# which passes with chance p. A ring goes ahead only if ALL of its tests pass.


def ring_arrows(ring):
    """Return the arrows a ring uses. (2, 5, 3) uses 2 -> 5, 5 -> 3 and 3 -> 2."""
    arrows = []
    for index in range(len(ring)):
        giver = ring[index]
        # The last family gives back to the first one, so wrap around with % len(ring).
        receiver = ring[(index + 1) % len(ring)]
        arrows.append((giver, receiver))
    return arrows


def simulate_night_before(pool, plan, p, n_nights, seed):
    """Play out n_nights random nights for one plan. Returns a list: transplants on each night.

    pool is only here so the call reads like the rest of the project (the plan's rings already
    say which arrows are tested). Each arrow's test passes with chance p, on its own.
    seed makes the nights repeatable: the same seed always gives the same nights.
    """
    rng = random.Random(seed)
    transplants_each_night = []
    for night in range(n_nights):
        transplants_tonight = 0
        for ring in plan:
            all_tests_pass = True
            for arrow in ring_arrows(ring):
                if rng.random() >= p:
                    all_tests_pass = False
            if all_tests_pass:
                transplants_tonight = transplants_tonight + len(ring)
        transplants_each_night.append(transplants_tonight)
    return transplants_each_night


def average(numbers):
    """The plain average of a list of numbers (0 for an empty list)."""
    if len(numbers) == 0:
        return 0.0
    total = 0
    for number in numbers:
        total = total + number
    return total / len(numbers)


def night_before_table(pools, p_values, solver, n_nights, seed):
    """Does the formula match what happens? One row per p.

    For each pool we pick the best plan at p (picked by expected transplants, as in run_sweep),
    then compare plan_value (the formula) with the average over n_nights simulated nights.
    Each row has: p, formula, simulated, difference (all averages per pool).
    """
    rows = []
    for p in p_values:
        formula_total = 0.0
        simulated_total = 0.0
        for pool_number in range(len(pools)):
            pool = pools[pool_number]
            plan = solver.solve(find_rings(pool, 3), p)
            formula_total = formula_total + plan_value(plan, p)
            # A different seed for every pool and p, so the nights are not all the same.
            night_seed = seed + 1000 * pool_number + round(100 * p)
            nights = simulate_night_before(pool, plan, p, n_nights, night_seed)
            simulated_total = simulated_total + average(nights)

        formula = formula_total / len(pools)
        simulated = simulated_total / len(pools)
        rows.append({
            "p": p,
            "formula": formula,
            "simulated": simulated,
            "difference": simulated - formula,
        })
    return rows


if __name__ == "__main__":
    # Try find_crossover on two made-up rows.
    fake_crossover_rows = [
        {"p": 0.8, "gain_by_expected": 9.3},
        {"p": 0.7, "gain_by_expected": 3.5},
    ]
    print(find_crossover(fake_crossover_rows))    # expect about 0.726

    # Try print_table on made-up rows with every column.
    fake_table_rows = [
        {"p": 0.8, "two_way": 33.28, "three_by_count": 34.33, "three_by_expected": 36.38,
         "gain_by_count": 3.2, "gain_by_expected": 9.3},
        {"p": 0.7, "two_way": 25.48, "three_by_count": 23.99, "three_by_expected": 26.37,
         "gain_by_count": -5.8, "gain_by_expected": 3.5},
    ]
    print_table(fake_table_rows)