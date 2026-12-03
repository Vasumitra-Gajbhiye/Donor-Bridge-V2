"""Scratch: Saidman-style PRA bands with India ABO mix; compare no-recourse vs back-arc recourse. Repo untouched."""
import sys, random
sys.path.insert(0, "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap")
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/scripts")
from pool import Family, Pool, can_give, INDIA_BLOOD_MIX
from rings import find_rings
from backarc_sweep import solve, value_no_recourse, value_internal_recourse, count_back_arcs

PRA_BANDS = [("low", 0.7019, 0.05), ("medium", 0.20, 0.45), ("high", 0.0981, 0.90)]

def make_pra_pool(n, seed):
    rng = random.Random(seed)
    groups = list(INDIA_BLOOD_MIX.keys()); weights = list(INDIA_BLOOD_MIX.values())
    fams = []; xm_pos = {}
    while len(fams) < n:
        patient = rng.choices(groups, weights)[0]; donor = rng.choices(groups, weights)[0]
        r = rng.random(); acc = 0
        for name, share, pos in PRA_BANDS:
            acc += share
            if r < acc:
                break
        own_xm_positive = rng.random() < pos
        if (not can_give(donor, patient)) or own_xm_positive:
            f = Family(len(fams) + 1, patient, donor); fams.append(f); xm_pos[f.id] = pos
    arrows = set()
    for fi in fams:
        for fj in fams:
            if fi.id != fj.id and can_give(fi.donor_blood, fj.patient_blood) and rng.random() >= xm_pos[fj.id]:
                arrows.add((fi.id, fj.id))
    return Pool(fams, arrows)

P_VALUES = [1.0, 0.9, 0.85, 0.8, 0.75, 0.7, 0.65]
N_POOLS = 20
tot = {p: [0.0, 0.0, 0.0] for p in P_VALUES}
stats = [0, 0, 0, 0]; arcs_total = 0
for seed in range(N_POOLS):
    pool = make_pra_pool(100, seed)
    arcs_total += len(pool.arrows)
    rings = find_rings(pool, 3); two = [r for r in rings if len(r) == 2]
    for r in rings:
        if len(r) == 3: stats[count_back_arcs(r, pool.arrows)] += 1
    for p in P_VALUES:
        plan2 = solve(two, [value_no_recourse(r, p) for r in two]); v2 = sum(value_no_recourse(r, p) for r in plan2)
        plan3 = solve(rings, [value_no_recourse(r, p) for r in rings]); v3 = sum(value_no_recourse(r, p) for r in plan3)
        w = [value_internal_recourse(r, p, pool.arrows) for r in rings]
        plan3r = solve(rings, w); v3r = sum(value_internal_recourse(r, p, pool.arrows) for r in plan3r)
        tot[p][0] += v2; tot[p][1] += v3; tot[p][2] += v3r
print("avg arcs per pool:", arcs_total / N_POOLS, "density:", arcs_total / N_POOLS / (100 * 99))
print("3-cycles by back-arcs (0,1,2,3):", stats)
for p in P_VALUES:
    v2, v3, v3r = [x / N_POOLS for x in tot[p]]
    print(f"{p:4.2f} 2way={v2:6.2f} 3way_noRec={v3:6.2f} ({100*(v3-v2)/v2:5.1f}%) 3way_rec={v3r:6.2f} ({100*(v3r-v2)/v2:5.1f}%)")
