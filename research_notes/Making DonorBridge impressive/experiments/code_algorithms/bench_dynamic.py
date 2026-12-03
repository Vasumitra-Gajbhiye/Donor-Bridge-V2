"""Multi-round (dynamic) simulation with a waiting queue (collections.deque).

Families arrive every month. Every `match_every` months we take everyone waiting,
find rings among them, pick a plan with the ILP (expected value at p), and run the
final tests. A ring goes ahead only if all its final tests pass; if one fails, its
families go back into the queue and the failed arrow is forgotten (we now know that
donor-patient pair does not work).

Common random numbers: arrivals, arrows and final-test outcomes are drawn up front per
seed, so every policy sees exactly the same families and the same test results.

Run from the repo root:
  uv run python <this file>
"""

import json
import multiprocessing
import os
import random
import statistics
import sys
import time
from collections import deque

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

OUT = os.path.join(HERE, "results", "dynamic.json")
MONTHS = 36
ARRIVALS_PER_MONTH = 10
SEEDS = list(range(10))
P_VALUES = [0.9, 0.8]
POLICIES = [(1, 2), (1, 3), (3, 2), (3, 3)]  # (match every k months, max ring length)


def make_world(seed, p):
    import exp_common as E
    from pool import INDIA_BLOOD_MIX, TISSUE_PASS_CHANCE, can_give
    rng = random.Random(seed)
    groups = list(INDIA_BLOOD_MIX.keys())
    weights = list(INDIA_BLOOD_MIX.values())
    families = []
    arrival_month = {}
    next_id = 1
    for month in range(MONTHS):
        joined = 0
        while joined < ARRIVALS_PER_MONTH:
            patient = rng.choices(groups, weights)[0]
            donor = rng.choices(groups, weights)[0]
            needs_swap = (not can_give(donor, patient)) or rng.random() >= TISSUE_PASS_CHANCE
            if needs_swap:
                families.append(E.Family(next_id, patient, donor))
                arrival_month[next_id] = month
                next_id += 1
                joined += 1
    arrows = set()
    test_passes = {}
    for a in families:
        for b in families:
            if a.id != b.id and can_give(a.donor_blood, b.patient_blood) and rng.random() < TISSUE_PASS_CHANCE:
                arrows.add((a.id, b.id))
                test_passes[(a.id, b.id)] = rng.random() < p
    return families, arrival_month, arrows, test_passes


def simulate(args):
    seed, p, match_every, max_len = args
    import exp_common as E
    families, arrival_month, all_arrows, test_passes = make_world(seed, p)
    family_by_id = {}
    for family in families:
        family_by_id[family.id] = family
    known_bad_arrows = set()
    waiting = deque()
    waits = []
    transplants_by_round = []
    failed_rings = 0
    solve_seconds = 0.0
    next_family = 0
    for month in range(MONTHS):
        while next_family < len(families) and arrival_month[families[next_family].id] == month:
            waiting.append(families[next_family])  # enqueue at the back
            next_family += 1
        if (month + 1) % match_every != 0:
            continue
        waiting_ids = set()
        for family in waiting:
            waiting_ids.add(family.id)
        arrows = set()
        for (a, b) in all_arrows:
            if a in waiting_ids and b in waiting_ids and (a, b) not in known_bad_arrows:
                arrows.add((a, b))
        pool = E.Pool(list(waiting), arrows)
        rings = E.find_rings(pool, max_len)
        start = time.perf_counter()
        plan = E.IlpSolver().solve(rings, p)
        solve_seconds += time.perf_counter() - start
        transplanted = set()
        for ring in plan:
            all_pass = True
            for k in range(len(ring)):
                arrow = (ring[k], ring[(k + 1) % len(ring)])
                if not test_passes[arrow]:
                    all_pass = False
                    known_bad_arrows.add(arrow)
            if all_pass:
                for family_id in ring:
                    transplanted.add(family_id)
                    waits.append(month - arrival_month[family_id])
            else:
                failed_rings += 1
        transplants_by_round.append(len(transplanted))
        # Rebuild the queue in arrival order: dequeue everyone, enqueue the ones still waiting.
        for _ in range(len(waiting)):
            family = waiting.popleft()
            if family.id not in transplanted:
                waiting.append(family)
    still_waiting = []
    for family in waiting:
        still_waiting.append(MONTHS - 1 - arrival_month[family.id])
    o_patients_waiting = 0
    for family in waiting:
        if family.patient_blood == "O":
            o_patients_waiting += 1
    return {"seed": seed, "p": p, "match_every": match_every, "max_len": max_len,
            "transplants": len(waits), "mean_wait": statistics.mean(waits) if waits else None,
            "median_wait": statistics.median(waits) if waits else None,
            "still_waiting": len(still_waiting), "o_patients_still_waiting": o_patients_waiting,
            "failed_rings": failed_rings, "rounds": len(transplants_by_round),
            "solve_seconds": solve_seconds, "arrived": len(families)}


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    tasks = []
    for p in P_VALUES:
        for seed in SEEDS:
            for match_every, max_len in POLICIES:
                tasks.append((seed, p, match_every, max_len))
    t0 = time.time()
    with multiprocessing.Pool(8) as workers:
        results = workers.map(simulate, tasks)
    print(f"done in {time.time() - t0:.0f} s")
    with open(OUT, "w") as f:
        json.dump(results, f, indent=1)
    for p in P_VALUES:
        for match_every, max_len in POLICIES:
            rows = [r for r in results if r["p"] == p and r["match_every"] == match_every and r["max_len"] == max_len]
            print(f"p={p} every {match_every} mo, rings<= {max_len}: "
                  f"transplants {statistics.mean(r['transplants'] for r in rows):6.1f}  "
                  f"mean wait {statistics.mean(r['mean_wait'] for r in rows):5.2f} mo  "
                  f"median wait {statistics.mean(r['median_wait'] for r in rows):5.2f}  "
                  f"still waiting {statistics.mean(r['still_waiting'] for r in rows):6.1f} "
                  f"(O patients {statistics.mean(r['o_patients_still_waiting'] for r in rows):5.1f})  "
                  f"failed rings {statistics.mean(r['failed_rings'] for r in rows):5.1f}  "
                  f"solve s {statistics.mean(r['solve_seconds'] for r in rows):5.1f}")


if __name__ == "__main__":
    main()
