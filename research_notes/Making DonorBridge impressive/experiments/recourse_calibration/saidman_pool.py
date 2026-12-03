"""A Saidman et al. (2006)-style pool generator, written the way pool.py is written (scratch only).

Source: Saidman, Roth, Sonmez, Unver & Delmonico, Transplantation 81(5):773-782, 2006,
"Simulation With OPTN/SRTR Patient Data" + Table 5.
  - ABO for patients AND donors from one US distribution: O 48.14, A 33.73, B 14.28, AB 3.85 (%)
  - PRA bands: low 70.19% (positive crossmatch 5%), medium 20.00% (45%), high 9.81% (90%)
  - patient female 40.90%; unrelated donor is a spouse 48.97% of the time (first simulation:
    only non-blood-related pairs)
  - wife receiving from husband: negative-crossmatch chance is 0.75 x the random-donor one,
    i.e. PRA* = 100 - 0.75 (100 - PRA)
  - a pair joins the pool only if ABO-incompatible or crossmatch-positive with its own donor;
    pairs are drawn until n incompatible pairs exist.
  - arrows: donor i -> patient j if ABO-compatible and a fresh crossmatch with chance
    (1 - patient j's PRA-band probability) is negative.
"""

import random

from common import can_give, Family, Pool

US_ABO = {"O": 0.4814, "A": 0.3373, "B": 0.1428, "AB": 0.0385}
INDIA_ABO = {"O": 0.3712, "A": 0.2288, "B": 0.3226, "AB": 0.0774}

# (name, share of patients, chance of a positive crossmatch with a random donor)
PRA_BANDS = [("low", 0.7019, 0.05), ("medium", 0.2000, 0.45), ("high", 0.0981, 0.90)]

FEMALE_PATIENT_SHARE = 0.4090
SPOUSE_DONOR_SHARE = 0.4897
HUSBAND_NEGATIVE_FACTOR = 0.75


class SaidmanFamily:
    """A Family plus the extra facts the Saidman model needs."""

    def __init__(self, id, patient_blood, donor_blood, pra_band, positive_crossmatch_chance,
                 patient_is_female, donor_is_spouse):
        self.id = id
        self.patient_blood = patient_blood
        self.donor_blood = donor_blood
        self.pra_band = pra_band
        self.positive_crossmatch_chance = positive_crossmatch_chance
        self.patient_is_female = patient_is_female
        self.donor_is_spouse = donor_is_spouse


def pick_from(rng, shares):
    groups = list(shares.keys())
    weights = list(shares.values())
    return rng.choices(groups, weights)[0]


def pick_pra_band(rng):
    names = []
    weights = []
    chances = {}
    for name, share, chance in PRA_BANDS:
        names.append(name)
        weights.append(share)
        chances[name] = chance
    band = rng.choices(names, weights)[0]
    return band, chances[band]


def make_saidman_pool(n, seed, abo_mix, female_share=FEMALE_PATIENT_SHARE, spouse_share=SPOUSE_DONOR_SHARE):
    """Return (pool, number_of_pairs_drawn). Families have ids 1..n."""
    rng = random.Random(seed)
    families = []
    pairs_drawn = 0
    while len(families) < n:
        pairs_drawn += 1
        patient_blood = pick_from(rng, abo_mix)
        donor_blood = pick_from(rng, abo_mix)
        band, positive_chance = pick_pra_band(rng)
        patient_is_female = rng.random() < female_share
        donor_is_spouse = rng.random() < spouse_share

        # Crossmatch with the family's own donor. A wife receiving from her husband is more
        # likely to be positive (pregnancy sensitisation): PRA* = 100 - 0.75 (100 - PRA).
        own_positive_chance = positive_chance
        if patient_is_female and donor_is_spouse:
            own_positive_chance = 1 - HUSBAND_NEGATIVE_FACTOR * (1 - positive_chance)

        blood_ok = can_give(donor_blood, patient_blood)
        own_crossmatch_positive = rng.random() < own_positive_chance
        if (not blood_ok) or own_crossmatch_positive:
            families.append(SaidmanFamily(len(families) + 1, patient_blood, donor_blood, band,
                                          positive_chance, patient_is_female, donor_is_spouse))

    arrows = set()
    for giver in families:
        for receiver in families:
            if giver.id == receiver.id:
                continue
            if can_give(giver.donor_blood, receiver.patient_blood):
                if rng.random() >= receiver.positive_crossmatch_chance:
                    arrows.add((giver.id, receiver.id))
    return Pool(families, arrows), pairs_drawn
