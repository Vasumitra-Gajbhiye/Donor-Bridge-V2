"""The live demo for the talk: the 6-family worked example, step by step.

It shows:
  1. the six families,
  2. every possible ring between them,
  3. what Greedy and Exact choose when every final test passes (p = 1.0),
  4. what they choose when each final test only passes 60% of the time (p = 0.6),
  5. the night before: one test fails, a ring is cancelled, and the freed families re-solve,
     then 1,000 random nights to check our formula.

Run:  uv run python kidney_swap/demo.py
"""

from pool import Family, Pool
from rings import find_rings, plan_value
from greedy import GreedySolver
from exact import ExactSolver
from sweep import simulate_night_before, average

# The night-before demo (upgrade B6): the plan picked at p = 1.0 is (1, 4) + (2, 5, 3),
# and on the night before surgery the final test on arrow 5 -> 3 fails.
FAILED_ARROW = (5, 3)
NIGHTS_TO_SIMULATE = 1000
P_FOR_NIGHTS = 0.8
NIGHTS_SEED = 2026


def build_example_pool():
    """Build the 6-family example from INSTRUCTIONS.md, typed in by hand."""
    families = [
        Family(1, "A", "B"),
        Family(2, "O", "B"),
        Family(3, "B", "O"),
        Family(4, "B", "O"),
        Family(5, "B", "B"),
        Family(6, "B", "AB"),
    ]

    # (i, j) means family i's donor can give a kidney to family j's patient.
    arrows = {
        (1, 4), (1, 6),
        (2, 3), (2, 4), (2, 5), (2, 6),
        (3, 1), (3, 2), (3, 4), (3, 5), (3, 6),
        (4, 1), (4, 2), (4, 6),
        (5, 3), (5, 4), (5, 6),
    }

    return Pool(families, arrows)


def print_line():
    print("-" * 60)


def print_families(pool):
    print("THE FAMILIES (each patient comes with a willing donor)")
    print_line()
    for family in pool.families:
        print(f"  Family {family.id}:  patient is {family.patient_blood:<2}  donor is {family.donor_blood}")
    print()


def print_rings(rings):
    print(f"ALL POSSIBLE RINGS ({len(rings)} of them)")
    print_line()
    for ring in rings:
        # Turn (2, 5, 3) into "2 -> 5 -> 3 -> 2" so the audience can follow the kidneys.
        steps = []
        for family_id in ring:
            steps.append(str(family_id))
        steps.append(str(ring[0]))
        # str(ring) with :<10 pads it to 10 characters, so the "means" column lines up.
        print(f"  {str(ring):<10} means   {' -> '.join(steps)}")
    print()


def print_plan(solver_name, plan, p):
    """Print one solver's plan, how many people it helps, and what it is worth on average."""
    people_helped = 0
    for ring in plan:
        people_helped = people_helped + len(ring)

    print(f"  {solver_name:<6} picks {plan}")
    print(f"         {people_helped} transplants planned, {plan_value(plan, p):.2f} expected")


def compare_solvers_at(rings, p):
    print(f"CHANCE EACH FINAL TEST PASSES: p = {p}")
    print_line()

    greedy_plan = GreedySolver().solve(rings, p)
    exact_plan = ExactSolver().solve(rings, p)

    print_plan("Greedy", greedy_plan, p)
    print_plan("Exact", exact_plan, p)
    print()
    return exact_plan


def night_before_story():
    """Work out the night-before demo on the 6-family example. Returns a dict of the results.

    1. Exact picks the plan at p = 1.0: (1, 4) + (2, 5, 3), 5 transplants.
    2. The test on FAILED_ARROW fails, so the ring that uses it is cancelled.
    3. Re-solve: the cancelled ring's families, plus anyone the plan left out, try again,
       without the failed arrow.
    4. Play out NIGHTS_TO_SIMULATE random nights at P_FOR_NIGHTS and compare the average
       with the formula (plan_value).
    """
    pool = build_example_pool()
    plan = ExactSolver().solve(find_rings(pool, 3), 1.0)

    # Which ring uses the failed arrow? That ring is cancelled; the others go ahead.
    cancelled_ring = None
    still_going_ahead = []
    for ring in plan:
        uses_failed_arrow = False
        for index in range(len(ring)):
            arrow = (ring[index], ring[(index + 1) % len(ring)])
            if arrow == FAILED_ARROW:
                uses_failed_arrow = True
        if uses_failed_arrow:
            cancelled_ring = ring
        else:
            still_going_ahead.append(ring)

    # The families who can try again: everyone not in a ring that is still going ahead.
    busy_families = []
    for ring in still_going_ahead:
        for family_id in ring:
            busy_families.append(family_id)
    free_families = []
    free_ids = []
    for family in pool.families:
        if family.id not in busy_families:
            free_families.append(family)
            free_ids.append(family.id)

    # Their arrows, minus the one that just failed.
    arrows_left = set()
    for (giver, receiver) in pool.arrows:
        if giver in free_ids and receiver in free_ids and (giver, receiver) != FAILED_ARROW:
            arrows_left.add((giver, receiver))

    # Re-solve by count (p = 1.0): it is the night before, so we take whatever still works.
    new_rings = ExactSolver().solve(find_rings(Pool(free_families, arrows_left), 3), 1.0)

    planned = 0
    for ring in plan:
        planned = planned + len(ring)
    without_resolve = 0
    for ring in still_going_ahead:
        without_resolve = without_resolve + len(ring)
    recovered = 0
    for ring in new_rings:
        recovered = recovered + len(ring)

    # Many random nights for the same plan: how many transplants each night?
    nights = simulate_night_before(pool, plan, P_FOR_NIGHTS, NIGHTS_TO_SIMULATE, NIGHTS_SEED)
    nights_with = {}
    for transplants in nights:
        if transplants in nights_with:
            nights_with[transplants] = nights_with[transplants] + 1
        else:
            nights_with[transplants] = 1

    return {
        "plan": plan,
        "failed_arrow": FAILED_ARROW,
        "cancelled_ring": cancelled_ring,
        "free_families": free_ids,
        "new_rings": new_rings,
        "planned": planned,
        "without_resolve": without_resolve,
        "with_resolve": without_resolve + recovered,
        "p": P_FOR_NIGHTS,
        "nights": NIGHTS_TO_SIMULATE,
        "formula": plan_value(plan, P_FOR_NIGHTS),
        "simulated": average(nights),
        "nights_with": nights_with,
    }


def demo_night_before():
    """Print the night-before demo in readable sentences, for the talk."""
    story = night_before_story()

    print("THE NIGHT BEFORE SURGERY")
    print_line()
    print(f"  The plan: {story['plan']}, {story['planned']} transplants.")
    giver, receiver = story["failed_arrow"]
    print(f"  Bad news: the final test from family {giver}'s donor to family {receiver}'s patient fails.")
    print(f"  Ring {story['cancelled_ring']} cannot go ahead, so only {story['without_resolve']} transplants are left.")
    print(f"  Re-solve: families {story['free_families']} try again without that arrow.")
    print(f"  They find {story['new_rings']}, so {story['with_resolve']} transplants go ahead instead.")
    print()

    print(f"{story['nights']} RANDOM NIGHTS AT p = {story['p']} (every test passes with chance p)")
    print_line()
    for transplants in sorted(story["nights_with"]):
        count = story["nights_with"][transplants]
        bar = "#" * round(count / 20)
        print(f"  {transplants} transplants: {count:4d} nights  {bar}")
    print(f"  Average over the nights: {story['simulated']:.3f}")
    print(f"  Our formula (k * p^k):   {story['formula']:.3f}")
    print()


if __name__ == "__main__":
    pool = build_example_pool()
    rings = find_rings(pool, 3)

    print()
    print_families(pool)
    print_rings(rings)

    # When every test passes, Exact finds a better plan than Greedy (5 transplants vs 3).
    plan_picked_by_count = compare_solvers_at(rings, 1.0)

    # When tests can fail, big rings are risky, and the best plan changes.
    compare_solvers_at(rings, 0.6)

    print("THE PUNCHLINE")
    print_line()
    print(f"  The plan picked at p = 1.0, {plan_picked_by_count},")
    print(f"  is only worth {plan_value(plan_picked_by_count, 0.6):.2f} expected transplants at p = 0.6.")
    print("  Planning for the real chance of failure does better.")
    print()

    # What actually happens when a test fails the night before (upgrade B6).
    demo_night_before()
