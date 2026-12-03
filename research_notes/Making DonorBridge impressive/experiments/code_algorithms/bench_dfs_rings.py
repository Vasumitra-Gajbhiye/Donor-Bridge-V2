"""DFS ring finder for rings up to length L (tests 4-way rings), cross-checked with
find_rings (L = 3) and networkx.simple_cycles (L = 4). Then: how much do 4-way rings add?

Run from the repo root:
  uv run python <this file>
"""

import json
import os
import statistics
import sys
import time

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

import networkx as nx  # noqa: E402

import exp_common as E  # noqa: E402

OUT = os.path.join(HERE, "results", "dfs_rings.json")


def find_rings_up_to(pool, max_len):
    """Every ring of 2..max_len families, each listed once, starting from its smallest id.

    gives_to[i] is the list of families that family i's donor can give to (a dict of lists).
    From each starting family we walk along arrows (depth-first search), only visiting
    families with a bigger id than the start, and never visiting a family twice.
    If we can step back to the start, the path is a ring.
    """
    gives_to = {}
    for family in pool.families:
        gives_to[family.id] = []
    for (giver, receiver) in pool.arrows:
        gives_to[giver].append(receiver)

    rings = []

    def walk(start, path):
        last = path[-1]
        for next_family in gives_to[last]:
            if next_family == start and len(path) >= 2:
                rings.append(tuple(path))
            elif next_family > start and next_family not in path and len(path) < max_len:
                path.append(next_family)
                walk(start, path)
                path.pop()

    for family in pool.families:
        walk(family.id, [family.id])
    return rings


def networkx_rings(pool, max_len):
    graph = nx.DiGraph()
    graph.add_nodes_from(f.id for f in pool.families)
    graph.add_edges_from(pool.arrows)
    found = set()
    for cycle in nx.simple_cycles(graph, length_bound=max_len):
        if len(cycle) >= 2:
            start = cycle.index(min(cycle))
            found.add(tuple(cycle[start:] + cycle[:start]))
    return found


def main():
    out = {"agreement": [], "counts": [], "gain": []}
    # 1. Agreement checks
    bad = 0
    for n in (10, 20, 30):
        for seed in range(20):
            pool = E.make_pool(n, seed)
            dfs3 = set(find_rings_up_to(pool, 3))
            loops3 = set(E.find_rings(pool, 3))
            dfs4 = set(find_rings_up_to(pool, 4))
            nx4 = networkx_rings(pool, 4)
            if dfs3 != loops3 or dfs4 != nx4:
                bad += 1
    out["agreement_failures_60_pools"] = bad
    print("agreement failures:", bad, flush=True)

    # 2. Counts and times vs n
    for n in (10, 20, 30, 50, 100):
        for seed in range(3):
            pool = E.make_pool(n, seed)
            t = time.perf_counter()
            loops3 = E.find_rings(pool, 3)
            t_loops3 = time.perf_counter() - t
            t = time.perf_counter()
            dfs3 = find_rings_up_to(pool, 3)
            t_dfs3 = time.perf_counter() - t
            t = time.perf_counter()
            dfs4 = find_rings_up_to(pool, 4)
            t_dfs4 = time.perf_counter() - t
            fours = sum(1 for r in dfs4 if len(r) == 4)
            out["counts"].append({"n": n, "seed": seed, "rings3": len(loops3), "rings4_total": len(dfs4),
                                  "four_way": fours, "t_loops3": t_loops3, "t_dfs3": t_dfs3, "t_dfs4": t_dfs4})
            print(n, seed, len(loops3), len(dfs4), fours, round(t_loops3, 4), round(t_dfs3, 4), round(t_dfs4, 3), flush=True)

    # 3. Gain from allowing 4-way rings (n = 50, 20 pools), ILP at several p
    for n, seeds in ((50, range(20)), (100, range(5))):
        for seed in seeds:
            pool = E.make_pool(n, seed)
            rings4 = find_rings_up_to(pool, 4)
            rings3 = [r for r in rings4 if len(r) <= 3]
            rings2 = [r for r in rings4 if len(r) == 2]
            for p in (1.0, 0.9, 0.8, 0.7):
                t = time.perf_counter()
                v2 = E.plan_value(E.IlpSolver().solve(rings2, p), p)
                v3 = E.plan_value(E.IlpSolver().solve(rings3, p), p)
                t3 = time.perf_counter() - t
                t = time.perf_counter()
                v4 = E.plan_value(E.IlpSolver().solve(rings4, p), p)
                t4 = time.perf_counter() - t
                out["gain"].append({"n": n, "seed": seed, "p": p, "v2": v2, "v3": v3, "v4": v4,
                                    "rings4": len(rings4), "t_ilp4": t4, "t_ilp23": t3})
            print("gain", n, seed, "done", flush=True)
    with open(OUT, "w") as f:
        json.dump(out, f, indent=1)
    for n in (50, 100):
        for p in (1.0, 0.9, 0.8, 0.7):
            rows = [r for r in out["gain"] if r["p"] == p and r["n"] == n]
            if not rows:
                continue
            s2 = sum(r["v2"] for r in rows)
            s3 = sum(r["v3"] for r in rows)
            s4 = sum(r["v4"] for r in rows)
            print(f"n={n} p={p}: 2-way {s2 / len(rows):.2f}  up to 3 {s3 / len(rows):.2f} ({(s3 - s2) / s2 * 100:.1f}%)  "
                  f"up to 4 {s4 / len(rows):.2f} ({(s4 - s3) / s3 * 100:.2f}% over 3-way)  "
                  f"ILP(4) mean {statistics.mean(r['t_ilp4'] for r in rows):.2f} s")


if __name__ == "__main__":
    main()
