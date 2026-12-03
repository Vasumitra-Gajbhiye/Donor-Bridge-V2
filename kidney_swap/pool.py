"""Generate simulated families and compatibility arrows for the exchange pool."""

import random


BLOOD_GROUPS = ["O", "A", "B", "AB"]

# Agrawal et al. (2014), 10,000 Indian donors, Table 2; DOI: 10.4103/0973-6247.137452.
# The study reports O 37.12%, A 22.88%, B 32.26%, and AB 7.74%.
INDIA_BLOOD_MIX = {"O": 0.3712, "A": 0.2288, "B": 0.3226, "AB": 0.0774}

# docs/original_plan.md: unrelated-pair crossmatch is positive about 11% of the time.
# This one number used to do two different jobs. They are now two constants:
#
# OWN_PAIR_TISSUE_PASS_CHANCE: the chance that a patient passes the tissue test with
#   their OWN donor. It only decides who ENTERS the pool (a blood-compatible family
#   joins only if this test fails).
OWN_PAIR_TISSUE_PASS_CHANCE = 0.89

# TISSUE_PASS_CHANCE: the chance that an arrow exists between two DIFFERENT families
#   whose blood groups match. make_pool uses it unless you pass a different
#   arrow_pass_chance. A lower value means fewer arrows (a sparser pool), like a pool
#   with many highly sensitised patients.
TISSUE_PASS_CHANCE = 0.89

GIVES_TO = {
    "O": ["O", "A", "B", "AB"],
    "A": ["A", "AB"],
    "B": ["B", "AB"],
    "AB": ["AB"],
}


def can_give(donor, patient):
    """Return whether the donor's blood group is compatible with the patient."""
    return patient in GIVES_TO[donor]


class Family:
    """One patient and their willing donor."""

    def __init__(self, id, patient_blood, donor_blood):
        self.id = id
        self.patient_blood = patient_blood
        self.donor_blood = donor_blood


class Pool:
    """A collection of families and directed compatibility arrows between them."""

    def __init__(self, families, arrows):
        self.families = families
        self.arrows = arrows


def make_pool(n, seed, arrow_pass_chance=TISSUE_PASS_CHANCE):
    """Generate exactly n families that need an exchange, plus their arrows.

    arrow_pass_chance is the chance that a blood-compatible arrow between two
    different families also passes the tissue test. Leave it out to get the usual
    pools. Changing it changes only the arrows, never which families join, so
    make_pool(n, seed, 0.5) has the same families as make_pool(n, seed).
    """
    if n < 0:
        raise ValueError("n must be zero or greater")

    rng = random.Random(seed)
    groups = list(INDIA_BLOOD_MIX.keys())
    weights = list(INDIA_BLOOD_MIX.values())

    families = []
    while len(families) < n:
        patient = rng.choices(groups, weights)[0]
        donor = rng.choices(groups, weights)[0]

        # A family joins when its donor cannot already donate to its own patient.
        # If blood works, a failed tissue test is also enough to need an exchange.
        if not can_give(donor, patient):
            families.append(Family(len(families) + 1, patient, donor))
        elif rng.random() >= OWN_PAIR_TISSUE_PASS_CHANCE:
            families.append(Family(len(families) + 1, patient, donor))

    arrows = set()
    for family_i in families:
        for family_j in families:
            if family_i.id == family_j.id:
                continue
            if can_give(family_i.donor_blood, family_j.patient_blood):
                if rng.random() < arrow_pass_chance:
                    arrows.add((family_i.id, family_j.id))

    return Pool(families, arrows)


def o_donor_shortfall(pool):
    """Return how many O patients can never be matched, whatever plan we choose.

    An O patient can only receive a kidney from an O donor (see GIVES_TO).
    Each donor gives at most one kidney, so at most (number of O donors)
    O patients can ever get a transplant. Every O patient beyond that
    is left out under any algorithm and any ring length.
    If there are at least as many O donors as O patients, the answer is 0.
    """
    o_patients = 0
    o_donors = 0
    for family in pool.families:
        if family.patient_blood == "O":
            o_patients = o_patients + 1
        if family.donor_blood == "O":
            o_donors = o_donors + 1

    shortfall = o_patients - o_donors
    if shortfall < 0:
        shortfall = 0
    return shortfall


if __name__ == "__main__":
    example_pool = make_pool(6, seed=1)
    print("Families:")
    for family in example_pool.families:
        print(
            f"  {family.id}: patient {family.patient_blood}, "
            f"donor {family.donor_blood}"
        )
    print("Compatibility arrows:")
    print(sorted(example_pool.arrows))
    print("O patients who can never be matched:", o_donor_shortfall(example_pool))

    # Same families, fewer arrows: only the arrow chance changes.
    sparser_pool = make_pool(6, seed=1, arrow_pass_chance=0.5)
    print("Arrows with arrow_pass_chance = 0.5:")
    print(sorted(sparser_pool.arrows))
