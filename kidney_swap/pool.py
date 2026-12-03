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

# ---------------------------------------------------------------------------------------
# Numbers for make_realistic_pool, all from one published study:
# Saidman, Roth, Sonmez, Unver & Delmonico (2006), "Increasing the opportunity of live
# kidney donation by matching for two- and three-way exchanges", Transplantation 81(5),
# 773-782, Table 5. They are US figures. Nobody has published Indian ones yet.
# ---------------------------------------------------------------------------------------

# The US blood mix. Saidman et al. use the same mix for patients and donors.
US_BLOOD_MIX = {"O": 0.4814, "A": 0.3373, "B": 0.1428, "AB": 0.0385}

# PRA ("panel reactive antibody") says how sensitised a patient is: how many donors their
# antibodies attack. Each row is (band name, share of patients in that band,
# chance that a crossmatch with a random donor comes back positive, which means "fail").
PRA_BANDS = [
    ("low", 0.7019, 0.05),       # PRA below 10%
    ("medium", 0.2000, 0.45),    # PRA 10% to 80%
    ("high", 0.0981, 0.90),      # PRA above 80%: very hard to match
]

# Share of patients who are women, and share of donors who are the patient's spouse.
FEMALE_PATIENT_SHARE = 0.4090
SPOUSE_DONOR_SHARE = 0.4897

# A wife receiving from her husband fails the crossmatch more often (pregnancy can make
# her body react to his tissue). Saidman et al. model this by multiplying her chance of
# PASSING by 0.75. Example: a low-PRA wife passes with a random donor 95% of the time,
# but with her husband only 0.75 * 95% = 71.25% of the time.
WIFE_FROM_HUSBAND_PASS_FACTOR = 0.75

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
    """One patient and their willing donor.

    crossmatch_fail_chance is the chance that this patient's crossmatch with a random
    donor fails. make_realistic_pool sets it from how sensitised the patient is (see PRA_BANDS)
    and uses it to draw the arrows. make_pool does not use it, so its families keep the
    default 0.11 (that is 1 - TISSUE_PASS_CHANCE).
    """

    def __init__(self, id, patient_blood, donor_blood, crossmatch_fail_chance=0.11):
        self.id = id
        self.patient_blood = patient_blood
        self.donor_blood = donor_blood
        self.crossmatch_fail_chance = crossmatch_fail_chance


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


def pick_pra_band(rng):
    """Pick a PRA band at random, using the shares in PRA_BANDS.

    Returns two values: the band name ("low", "medium" or "high") and the chance that
    a crossmatch with a random donor fails for a patient in that band.
    """
    band_names = []
    band_shares = []
    for band_name, share, fail_chance in PRA_BANDS:
        band_names.append(band_name)
        band_shares.append(share)

    picked_name = rng.choices(band_names, band_shares)[0]

    for band_name, share, fail_chance in PRA_BANDS:
        if band_name == picked_name:
            return band_name, fail_chance


def make_realistic_pool(n, seed, blood_mix=US_BLOOD_MIX):
    """Generate exactly n families the way Saidman et al. (2006) did, plus their arrows.

    How it differs from make_pool:
      - Each patient gets a PRA band (low, medium or high). A high-PRA patient fails the
        crossmatch with 90% of donors, a low-PRA patient with only 5%. In make_pool every
        patient fails with 11%.
      - A wife receiving from her husband fails her own crossmatch more often.
      - blood_mix lets us choose the US mix (to compare with the paper) or INDIA_BLOOD_MIX.

    With the US mix and n = 100 this gives about the same number of transplants as
    Table 6 of the paper. compare_solvers.py checks that.
    """
    if n < 0:
        raise ValueError("n must be zero or greater")

    rng = random.Random(seed)
    groups = list(blood_mix.keys())
    weights = list(blood_mix.values())

    families = []
    while len(families) < n:
        patient = rng.choices(groups, weights)[0]
        donor = rng.choices(groups, weights)[0]
        band_name, fail_chance = pick_pra_band(rng)
        patient_is_female = rng.random() < FEMALE_PATIENT_SHARE
        donor_is_spouse = rng.random() < SPOUSE_DONOR_SHARE

        # The chance that the family's OWN crossmatch fails.
        # For a wife receiving from her husband, her chance of passing is cut to 75%.
        own_fail_chance = fail_chance
        if patient_is_female and donor_is_spouse:
            own_pass_chance = WIFE_FROM_HUSBAND_PASS_FACTOR * (1 - fail_chance)
            own_fail_chance = 1 - own_pass_chance

        # We always roll the dice for the own crossmatch, even when blood already fails,
        # so that every family uses up the same number of random numbers.
        own_crossmatch_fails = rng.random() < own_fail_chance

        # A family joins when its donor cannot give to its own patient:
        # either the blood does not match, or the blood matches but the crossmatch fails.
        if not can_give(donor, patient):
            families.append(Family(len(families) + 1, patient, donor, fail_chance))
        elif own_crossmatch_fails:
            families.append(Family(len(families) + 1, patient, donor, fail_chance))

    # An arrow i -> j needs matching blood, and then a crossmatch that passes.
    # The crossmatch depends on the patient: a high-PRA patient j gets very few arrows.
    arrows = set()
    for family_i in families:
        for family_j in families:
            if family_i.id == family_j.id:
                continue
            if can_give(family_i.donor_blood, family_j.patient_blood):
                if rng.random() >= family_j.crossmatch_fail_chance:
                    arrows.add((family_i.id, family_j.id))

    return Pool(families, arrows)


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

    realistic_pool = make_realistic_pool(100, seed=0)
    hard_to_match = 0
    for family in realistic_pool.families:
        if family.crossmatch_fail_chance >= 0.9:
            hard_to_match = hard_to_match + 1
    print()
    print("A realistic (Saidman-style) pool of 100 families:")
    print(f"  {len(realistic_pool.arrows)} arrows, {hard_to_match} high-PRA (hard to match) patients")
