"""Rings: finding every possible kidney swap in a pool, and working out what a plan is worth.

A "ring" is a tuple of family ids, like (2, 5, 3).
It means: family 2's donor gives to family 5's patient,
          family 5's donor gives to family 3's patient,
          family 3's donor gives to family 2's patient (back to the start).

A "plan" is a list of rings that we decide to carry out, like [(1, 4), (2, 5, 3)].
"""


def ring_value(ring, p):
    """Return the expected number of transplants from one ring.

    p is the chance that one final tissue test passes.
    A ring of size k only goes ahead if all k final tests pass,
    which happens with chance p * p * ... * p (k times) = p ** k.
    If it goes ahead we get k transplants, so on average we get k * p ** k.
    """
    ring_size = len(ring)
    return ring_size * p ** ring_size


def plan_value(plan, p):
    """Return the expected number of transplants from a whole plan.

    This is just ring_value added up over every ring in the plan.
    An empty plan is worth 0.
    """
    total_value = 0
    for ring in plan:
        total_value = total_value + ring_value(ring, p)
    return total_value


def find_rings(pool, max_len):
    """Return a list of every possible ring in the pool.

    pool.families is a list of families (each one has an .id).
    pool.arrows is a set of (i, j) tuples, meaning family i's donor can give to family j's patient.
    max_len is 2 (only 2-way swaps) or 3 (2-way swaps and 3-way rings).

    All 2-way swaps come first, then all 3-way rings.
    Each ring is listed once, starting from its smallest id.
    """
    # Read the ids from the families. They are not always 1, 2, 3, ...
    ids = []
    for family in pool.families:
        ids.append(family.id)

    rings = []

    # 2-way swaps: a gives to b AND b gives to a.
    # We only keep a < b, so (1, 4) is listed but (4, 1) is not (it is the same swap).
    for a in ids:
        for b in ids:
            if a < b and (a, b) in pool.arrows and (b, a) in pool.arrows:
                rings.append((a, b))

    # 3-way rings: a gives to b, b gives to c, c gives back to a.
    # a must be the smallest id in the ring, so each ring is listed once.
    # We do NOT need b < c: (2, 5, 3) and (2, 3, 5) are different rings
    # because the arrows go in a different direction.
    if max_len >= 3:
        for a in ids:
            for b in ids:
                # Check the first arrow before the third loop, so we skip most of the work early.
                if a < b and (a, b) in pool.arrows:
                    for c in ids:
                        c_is_new = a < c and b != c
                        if c_is_new and (b, c) in pool.arrows and (c, a) in pool.arrows:
                            rings.append((a, b, c))

    return rings


def families_left_out(pool, plan):
    """Return the list of families in the pool that are not in any ring of the plan.

    These are the families who get no transplant from this plan.
    The order is the same as in pool.families.
    """
    # First collect every family id that appears in some ring of the plan.
    ids_in_plan = set()
    for ring in plan:
        for family_id in ring:
            ids_in_plan.add(family_id)

    # Then keep every family whose id was not collected.
    left_out = []
    for family in pool.families:
        if family.id not in ids_in_plan:
            left_out.append(family)
    return left_out


def count_blood_pair_types(families):
    """Count how many families have each (patient blood, donor blood) pair.

    The keys are strings written "patient-donor", so "O-A" means
    an O patient whose donor is A. For example: {"O-A": 12, "B-A": 3}.
    Pair types with no families are simply missing from the dictionary.
    """
    counts = {}
    for family in families:
        pair_type = family.patient_blood + "-" + family.donor_blood
        if pair_type in counts:
            counts[pair_type] = counts[pair_type] + 1
        else:
            counts[pair_type] = 1
    return counts


# ---- Back-ups (back-arcs) ----
# Take the 3-way ring (a, b, c): a gives to b, b gives to c, c gives to a.
# If the reverse arrow b -> a also exists, then a and b could swap on their own: (a, b) is a
# 2-way swap hiding inside the ring. That reverse arrow is called a "back-arc".
# If one test in the ring fails (say c drops out), the hidden swap can still go ahead.
# The UK programme counts these back-ups when it picks rings (Manlove & O'Malley 2014).


def count_back_arcs(ring, arrows):
    """Return how many back-arcs (0 to 3) a ring has. A 2-way swap always has 0."""
    if len(ring) != 3:
        return 0

    a = ring[0]
    b = ring[1]
    c = ring[2]

    # The ring uses a -> b, b -> c and c -> a. The back-arcs are those three arrows reversed.
    back_arcs = 0
    if (b, a) in arrows:
        back_arcs = back_arcs + 1
    if (c, b) in arrows:
        back_arcs = back_arcs + 1
    if (a, c) in arrows:
        back_arcs = back_arcs + 1
    return back_arcs


def ring_value_with_backup(ring, p, arrows):
    """Return the expected transplants from one ring, counting its back-ups.

    Every arrow's final test (ring arrows and back-arcs) passes on its own with chance p.
    If all 3 ring tests pass we get 3 transplants. If not, but a hidden 2-way swap has both
    of its tests passing, that swap goes ahead and we get 2.
    The formulas below were worked out by listing every pass/fail outcome
    (research_notes/Making DonorBridge impressive/recourse_and_calibration_experiments.md).
    Note: only 3-way rings get a back-up here. A 2-way swap has no back-up, so it is still 2 * p ** 2.
    """
    if len(ring) == 2:
        return 2 * p ** 2

    back_arcs = count_back_arcs(ring, arrows)
    all_three_pass = 3 * p ** 3

    if back_arcs == 0:
        return all_three_pass
    elif back_arcs == 1:
        return all_three_pass + 2 * p ** 2 * (1 - p ** 2)
    elif back_arcs == 2:
        return all_three_pass + 2 * (2 * p ** 2 - 3 * p ** 4 + p ** 5)
    else:
        return all_three_pass + 2 * (3 * p ** 2 - 6 * p ** 4 + 3 * p ** 5)


def plan_value_with_backup(plan, p, arrows):
    """Return the expected transplants from a whole plan, counting back-ups. Empty plan: 0."""
    total_value = 0
    for ring in plan:
        total_value = total_value + ring_value_with_backup(ring, p, arrows)
    return total_value


if __name__ == "__main__":
    # Small demo: the 2-family swap and 3-family ring from the worked example.
    print("Value of the swap (1, 4) at p = 0.6:", ring_value((1, 4), 0.6))
    print("Value of the ring (2, 5, 3) at p = 0.6:", ring_value((2, 5, 3), 0.6))
    print("Value of the plan [(1, 4), (2, 5, 3)] at p = 0.6:", plan_value([(1, 4), (2, 5, 3)], 0.6))
    print("Value of an empty plan:", plan_value([], 0.6))

    # Small demo of who is left out, using a generated pool of 20 families.
    # (pool.py is only imported here, so the rest of this file does not depend on it.)
    from pool import make_pool
    demo_pool = make_pool(20, seed=1)
    demo_rings = find_rings(demo_pool, 3)
    demo_plan = demo_rings[:1]
    left_out = families_left_out(demo_pool, demo_plan)
    print("Plan:", demo_plan)
    print("Families left out:", len(left_out), "of", len(demo_pool.families))
    print("Their blood pair types:", count_blood_pair_types(left_out))

    # Back-ups: the ring (1, 2, 3) with 0, 1, 2 and 3 reverse arrows, at p = 0.8.
    # Expect 1.536, 1.997, 2.294 and 2.427.
    ring_arrows = {(1, 2), (2, 3), (3, 1)}
    back_arcs_to_add = [(2, 1), (3, 2), (1, 3)]
    arrows_so_far = set(ring_arrows)
    print("Ring (1, 2, 3) at p = 0.8, 0 back-arcs:", round(ring_value_with_backup((1, 2, 3), 0.8, arrows_so_far), 3))
    for number_added in range(1, 4):
        arrows_so_far.add(back_arcs_to_add[number_added - 1])
        value = ring_value_with_backup((1, 2, 3), 0.8, arrows_so_far)
        print(f"Ring (1, 2, 3) at p = 0.8, {number_added} back-arcs:", round(value, 3))
