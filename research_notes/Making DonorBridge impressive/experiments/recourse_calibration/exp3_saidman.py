"""Experiment 3: Saidman-style generator. Part A = benchmark check at p = 1, Part B = p sweeps.

Usage:
  uv run python exp3_saidman.py calib N_POOLS OUT_JSON            # n = 25 and 100, US mix, p = 1
  uv run python exp3_saidman.py sweep MIX N_POOLS OUT_JSON [FEMALE_SHARE]   # MIX = us | india
"""

import json
import sys
import time
from multiprocessing import Pool as ProcessPool

from common import find_rings, solve_kpk, back_arcs_of, crossover, gain
from saidman_pool import make_saidman_pool, US_ABO, INDIA_ABO, FEMALE_PATIENT_SHARE
from sweep_lib import analyse_pool, aggregate, POLICIES
from exp1_current_model import FINE_GRID, TEAM_GRID, summarise


def calib_work(args):
    n, seed, mix_name = args
    mix = US_ABO if mix_name == "us" else INDIA_ABO
    pool, drawn = make_saidman_pool(n, seed, mix)
    rings = find_rings(pool, 3)
    two_rings = [r for r in rings if len(r) == 2]
    two = sum(len(r) for r in solve_kpk(two_rings, 1.0))
    three = sum(len(r) for r in solve_kpk(rings, 1.0))
    n3 = len(rings) - len(two_rings)
    with_back = sum(1 for r in rings if len(r) == 3 and len(back_arcs_of(r, pool.arrows)) > 0)
    high = sum(1 for f in pool.families if f.pra_band == "high")
    o_patients = sum(1 for f in pool.families if f.patient_blood == "O")
    return {"n": n, "seed": seed, "two": two, "three": three, "drawn": drawn, "arcs": len(pool.arrows),
            "n2": len(two_rings), "n3": n3, "n3_with_back": with_back, "high_pra": high, "o_patients": o_patients}


def sweep_work(args):
    seed, mix_name, female_share = args
    mix = US_ABO if mix_name == "us" else INDIA_ABO
    pool, drawn = make_saidman_pool(100, seed, mix, female_share=female_share)
    out = analyse_pool(pool, FINE_GRID)
    out["drawn"] = drawn
    return out


def mean_sd(values):
    m = sum(values) / len(values)
    sd = (sum((x - m) ** 2 for x in values) / (len(values) - 1)) ** 0.5
    return m, sd


if __name__ == "__main__":
    part = sys.argv[1]
    start = time.time()
    if part == "calib":
        n_pools = int(sys.argv[2])
        out_path = sys.argv[3]
        report = {}
        for mix_name in ["us", "india"]:
            for n in [25, 100]:
                jobs = [(n, seed, mix_name) for seed in range(n_pools)]
                with ProcessPool(10) as pp:
                    res = pp.map(calib_work, jobs)
                row = {}
                for key in ["two", "three", "drawn", "arcs", "n2", "n3", "n3_with_back", "high_pra", "o_patients"]:
                    row[key] = mean_sd([r[key] for r in res])
                gains = [gain(r["three"], r["two"]) for r in res]
                row["gain_of_means"] = gain(row["three"][0], row["two"][0])
                row["mean_of_gains"] = mean_sd(gains)
                report[f"{mix_name}_n{n}"] = row
                print(f"{mix_name} n={n} pools={n_pools}: 2-way {row['two'][0]:.3f} (sd {row['two'][1]:.3f}), "
                      f"2+3-way {row['three'][0]:.3f} (sd {row['three'][1]:.3f}), gain {row['gain_of_means']:.1f}%; "
                      f"pairs drawn {row['drawn'][0]:.1f}; arcs {row['arcs'][0]:.0f} "
                      f"(density {row['arcs'][0]/(n*(n-1))*100:.1f}%); 2-cycles {row['n2'][0]:.1f}; "
                      f"3-cycles {row['n3'][0]:.1f} (with back-arc {row['n3_with_back'][0]:.1f}); "
                      f"high-PRA patients {row['high_pra'][0]:.1f}; O patients {row['o_patients'][0]:.1f}")
        print(f"runtime {time.time()-start:.1f}s")
        with open(out_path, "w") as f:
            json.dump(report, f)
    else:
        mix_name = sys.argv[2]
        n_pools = int(sys.argv[3])
        out_path = sys.argv[4]
        female_share = float(sys.argv[5]) if len(sys.argv) > 5 else FEMALE_PATIENT_SHARE
        jobs = [(seed, mix_name, female_share) for seed in range(n_pools)]
        with ProcessPool(10) as pp:
            results = pp.map(sweep_work, jobs)
        agg = aggregate(results, FINE_GRID)
        text, cross, gains = summarise(agg, f"Saidman generator, {mix_name} ABO, female share {female_share}, "
                                            f"seeds 0..{n_pools-1}")
        print(text)
        g1 = [gain(r["per_p"][1.0]["exp"], r["per_p"][1.0]["two"]) for r in results]
        m, sd = mean_sd(g1)
        print(f"per-pool gain at p=1: mean {m:.2f}% sd {sd:.2f}% se {sd/len(g1)**0.5:.2f}%; "
              f"pairs drawn per pool {sum(r['drawn'] for r in results)/len(results):.1f}")
        # bootstrap-free uncertainty for p*: split pools into halves
        halves = []
        for part_index in range(2):
            sub = results[part_index::2]
            a = aggregate(sub, FINE_GRID)
            gs = [gain(a["per_p"][p]["exp"], a["per_p"][p]["two"]) for p in FINE_GRID]
            halves.append(crossover(FINE_GRID, gs))
        print("p* (exp, fine grid) on even/odd halves of the pools:", halves)
        print(f"runtime {time.time()-start:.1f}s")
        with open(out_path, "w") as f:
            json.dump({"mix": mix_name, "female_share": female_share, "n_pools": n_pools,
                       "agg": {k: v for k, v in agg.items() if k != "per_p"},
                       "per_p": {str(p): agg["per_p"][p] for p in FINE_GRID}, "cross": cross, "gains": gains,
                       "halves": halves}, f)
