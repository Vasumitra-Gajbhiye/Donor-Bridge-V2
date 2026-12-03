"""p*: fine grid, monotonicity check, binary search, seed sensitivity, and run_sweep speed-ups.

Run from the repo root:
  uv run python <this file>
"""

import json
import multiprocessing
import os
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

OUT = os.path.join(HERE, "results", "pstar.json")
N_FAMILIES = 100
THRESHOLD = 5.0
WORKERS = 8


def pool_rings(seed):
    import exp_common as E
    pool = E.make_pool(N_FAMILIES, seed)
    return E.find_rings(pool, 3)


def two_way_count(seed):
    """Max number of disjoint 2-way swaps (the 2-way plan does not depend on p). ILP + networkx check."""
    import exp_common as E
    import networkx as nx
    rings = pool_rings(seed)
    two = [r for r in rings if len(r) == 2]
    plan = E.IlpSolver().solve(two, 1.0)
    graph = nx.Graph()
    graph.add_edges_from(two)
    matching = nx.max_weight_matching(graph, maxcardinality=True)
    return seed, len(plan), len(matching)


def three_way_value(args):
    seed, p = args
    import exp_common as E
    rings = pool_rings(seed)
    start = time.perf_counter()
    plan = E.IlpSolver().solve(list(rings), p)
    seconds = time.perf_counter() - start
    twos = 0
    threes = 0
    for ring in plan:
        if len(ring) == 2:
            twos += 1
        else:
            threes += 1
    return seed, p, E.plan_value(plan, p), twos, threes, seconds


def gain_from(values, matchings, seeds, p):
    total_three = 0.0
    total_two = 0.0
    for seed in seeds:
        total_three += values[(seed, p)]
        total_two += 2 * p * p * matchings[seed]
    if total_two == 0:
        return 0.0
    return (total_three - total_two) / total_two * 100


def main():
    os.makedirs(os.path.dirname(OUT), exist_ok=True)
    out = {}
    workers = multiprocessing.Pool(WORKERS)
    t0 = time.time()

    # 1. Two-way matching sizes for seeds 0..199 (once per pool, p-independent).
    all_seeds = list(range(200))
    matchings = {}
    mismatch = 0
    for seed, ilp_count, nx_count in workers.map(two_way_count, all_seeds):
        matchings[seed] = ilp_count
        if ilp_count != nx_count:
            mismatch += 1
    out["two_way_matching_ilp_vs_networkx_mismatches"] = mismatch
    print(f"matchings done {time.time() - t0:.0f} s, ilp vs networkx mismatches = {mismatch}", flush=True)

    # 2. Fine grid on the main.py pools (seeds 0..19), p = 1.00 .. 0.50 step 0.01.
    main_seeds = list(range(20))
    grid = [round(1.0 - 0.01 * k, 2) for k in range(51)]
    values = {}
    tasks = [(seed, p) for seed in main_seeds for p in grid]
    t_grid = time.time()
    ilp_seconds = []
    plan_mix = {}
    for seed, p, value, twos, threes, seconds in workers.map(three_way_value, tasks):
        values[(seed, p)] = value
        ilp_seconds.append(seconds)
        plan_mix.setdefault(p, [0, 0])
        plan_mix[p][0] += twos
        plan_mix[p][1] += threes
    grid_rows = []
    for p in grid:
        grid_rows.append({"p": p, "gain": gain_from(values, matchings, main_seeds, p),
                          "two_rings_in_plans": plan_mix[p][0], "three_rings_in_plans": plan_mix[p][1]})
    monotone = True
    for k in range(1, len(grid_rows)):
        if grid_rows[k]["gain"] > grid_rows[k - 1]["gain"] + 1e-9:
            monotone = False
    out["fine_grid"] = grid_rows
    out["fine_grid_monotone_nonincreasing_as_p_falls"] = monotone
    out["fine_grid_ilp_solves"] = len(tasks)
    out["fine_grid_wall_seconds_8_workers"] = time.time() - t_grid
    out["ilp_seconds_n100_mean"] = sum(ilp_seconds) / len(ilp_seconds)
    out["ilp_seconds_n100_max"] = max(ilp_seconds)
    print(f"grid done {time.time() - t0:.0f} s, monotone = {monotone}", flush=True)

    # 3. Binary search on the main.py pools.
    def binary_search_pstar(seeds, tolerance):
        low = 0.5
        high = 1.0
        evaluations = []
        while high - low > tolerance:
            middle = (low + high) / 2
            results = workers.map(three_way_value, [(seed, middle) for seed in seeds])
            for seed, p, value, twos, threes, seconds in results:
                values[(seed, p)] = value
            gain = gain_from(values, matchings, seeds, middle)
            evaluations.append({"p": middle, "gain": gain})
            if gain >= THRESHOLD:
                high = middle
            else:
                low = middle
        return high, low, evaluations

    t_bs = time.time()
    p_high, p_low, evals = binary_search_pstar(main_seeds, 0.001)
    out["binary_search_main"] = {"p_star_high": p_high, "p_star_low": p_low, "evaluations": evals,
                                 "ilp_solves": len(evals) * len(main_seeds) + len(main_seeds),
                                 "wall_seconds_8_workers": time.time() - t_bs}
    print(f"binary search main: p* in ({p_low:.4f}, {p_high:.4f}] after {len(evals)} evaluations", flush=True)

    # 4. Seed sensitivity: 10 disjoint sets of 20 pools, plus all 200 pooled.
    sets = []
    for k in range(10):
        seeds = list(range(20 * k, 20 * k + 20))
        hi, lo, ev = binary_search_pstar(seeds, 0.002)
        sets.append({"seeds": f"{seeds[0]}-{seeds[-1]}", "p_star": (hi + lo) / 2, "evaluations": len(ev)})
        print(f"set {seeds[0]}-{seeds[-1]}: p* ~ {(hi + lo) / 2:.4f}", flush=True)
    out["seed_sets"] = sets
    hi, lo, ev = binary_search_pstar(all_seeds, 0.002)
    out["pooled_200"] = {"p_star": (hi + lo) / 2, "evaluations": len(ev)}
    print(f"pooled 200: p* ~ {(hi + lo) / 2:.4f}  ({time.time() - t0:.0f} s)", flush=True)

    with open(OUT, "w") as f:
        json.dump(out, f, indent=1)
    print("saved", OUT)


if __name__ == "__main__":
    main()
