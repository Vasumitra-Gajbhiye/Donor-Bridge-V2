"""Copy of the repo's make_pool with the two jobs of TISSUE_PASS_CHANCE separated:
entry_pass = own-pair crossmatch pass chance (decides who ENTERS the pool),
arrow_pass = pass chance used to DRAW arrows between different families.
With entry_pass = arrow_pass = 0.89 it makes exactly the repo's pools (same random calls)."""
import random, sys
sys.path.insert(0, "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap")
from pool import Family, Pool, can_give, INDIA_BLOOD_MIX

def make_pool_variant(n, seed, entry_pass=0.89, arrow_pass=0.89):
    rng = random.Random(seed)
    groups = list(INDIA_BLOOD_MIX.keys()); weights = list(INDIA_BLOOD_MIX.values())
    families = []
    while len(families) < n:
        patient = rng.choices(groups, weights)[0]
        donor = rng.choices(groups, weights)[0]
        if not can_give(donor, patient):
            families.append(Family(len(families) + 1, patient, donor))
        elif rng.random() >= entry_pass:
            families.append(Family(len(families) + 1, patient, donor))
    arrows = set()
    for fi in families:
        for fj in families:
            if fi.id == fj.id:
                continue
            if can_give(fi.donor_blood, fj.patient_blood):
                if rng.random() < arrow_pass:
                    arrows.add((fi.id, fj.id))
    return Pool(families, arrows)

if __name__ == "__main__":
    from pool import make_pool
    same = 0
    for seed in range(50):
        a = make_pool(100, seed); b = make_pool_variant(100, seed)
        if a.arrows == b.arrows and [(f.patient_blood, f.donor_blood) for f in a.families] == [(f.patient_blood, f.donor_blood) for f in b.families]:
            same += 1
    print("identical to repo make_pool in", same, "/ 50 seeds")
