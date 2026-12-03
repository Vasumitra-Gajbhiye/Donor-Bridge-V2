"""Experiment 2: Monte Carlo of night-before crossmatch failures, with and without re-solving.

Usage: uv run python exp2_monte_carlo.py N_POOLS N_FAMILIES N_FUTURES OUT_JSON [TISSUE] [GENERATOR]
GENERATOR = "repo" (kidney_swap/pool.make_pool) or "saidman_us" / "saidman_india".

For every pool, p and future we sample EVERY arc of the pool once (pass with chance p),
and evaluate every policy on the same sampled future (common random numbers):

  a   no recourse: a ring gives k transplants only if all its k arcs pass.  (Should equal k p^k sums.)
  b1  a + embedded 2-cycle fallback: a failed 3-ring still gives 2 if one of its embedded
      2-cycles has both arcs passing (the back-arc is crossmatched after the failure).
  b2  a + one realistic internal re-solve: families of failed rings are re-matched among
      themselves, using every arc not already known to fail; the re-solve scores a ring
      k * p^(number of its arcs not yet tested) (count policy: k); the chosen rings then
      go ahead only if their (sampled) arcs pass.
  b3  a + oracle internal re-solve: same families, but only arcs that truly pass, max count
      (upper bound on internal recourse).
  c   a + one realistic re-solve over failed-ring families AND families the plan left
      unmatched (a full "night-before" re-run of the optimiser on everyone still waiting).

The 2-way-only policy re-solves with 2-cycles only (same rules as its first round).
"""

import json
import sys
import time
from multiprocessing import Pool as ProcessPool

import numpy as np

from common import (find_rings, plan_value, plan_value_recourse, back_arcs_of, fast_solve, small_solve,
                    solve_kpk, solve_recourse, solve_uk_style, crossover, gain)

P_LIST = [0.9, 0.8, 0.7, 0.6, 0.5]
POLICIES = ["two", "count", "exp", "rec", "uk"]
VARIANTS = ["a", "b1", "b2", "b3", "c"]


def make_any_pool(generator, n_families, seed, tissue):
    if generator == "repo":
        import pool as pool_module
        pool_module.TISSUE_PASS_CHANCE = tissue
        return pool_module.make_pool(n_families, seed)
    from saidman_pool import make_saidman_pool, US_ABO, INDIA_ABO
    mix = US_ABO if generator == "saidman_us" else INDIA_ABO
    return make_saidman_pool(n_families, seed, mix)[0]


def ring_arcs(ring):
    arcs = []
    for i in range(len(ring)):
        arcs.append((ring[i], ring[(i + 1) % len(ring)]))
    return arcs


def cycles_among(family_set, out_nb, max_len, arc_allowed):
    found = []
    for a in sorted(family_set):
        for b in out_nb[a]:
            if b in family_set and b > a and arc_allowed(a, b):
                if a in out_nb[b] and arc_allowed(b, a):
                    found.append((a, b))
                if max_len >= 3:
                    for c in out_nb[b]:
                        if c in family_set and c > a and c != b and arc_allowed(b, c) \
                                and a in out_nb[c] and arc_allowed(c, a):
                            found.append((a, b, c))
    return found


def mc_pool(args):
    seed, n_families, n_futures, n_solve, tissue, generator, p_list = args
    t0 = time.time()
    pool = make_any_pool(generator, n_families, seed, tissue)
    arrows = pool.arrows
    arc_list = sorted(arrows)
    arc_index = {arc: i for i, arc in enumerate(arc_list)}
    out_nb = {f.id: set() for f in pool.families}
    for (i, j) in arrows:
        out_nb[i].add(j)
    all_ids = set(f.id for f in pool.families)
    rings = find_rings(pool, 3)
    two_rings = [r for r in rings if len(r) == 2]

    fixed_plans = {
        "two": solve_kpk(two_rings, 1.0),
        "count": solve_kpk(rings, 1.0),
        "uk": solve_uk_style(rings, arrows),
    }
    result = {"seed": seed, "per_p": {}}
    for p in p_list:
        plans = dict(fixed_plans)
        plans["exp"] = solve_kpk(rings, p)
        plans["rec"] = solve_recourse(rings, p, arrows)
        exact = {pol: plan_value(plans[pol], p) for pol in POLICIES}
        exact_rec = {pol: plan_value_recourse(plans[pol], p, arrows) for pol in POLICIES}
        sums = {pol: {v: 0.0 for v in VARIANTS} for pol in POLICIES}
        sqs = {pol: {v: 0.0 for v in VARIANTS} for pol in POLICIES}
        counts = {v: 0 for v in VARIANTS}
        rng = np.random.default_rng([seed, int(round(p * 100)), 2026])
        for future in range(n_futures):
            passes = rng.random(len(arc_list)) < p

            def arc_passes(i, j):
                return bool(passes[arc_index[(i, j)]])

            for pol in POLICIES:
                plan = plans[pol]
                max_len = 2 if pol == "two" else 3
                a = 0
                embedded = 0
                freed = set()
                matched = set()
                tested_fail = set()
                tested_pass = set()
                for ring in plan:
                    matched.update(ring)
                    ok = True
                    for arc in ring_arcs(ring):
                        if arc_passes(*arc):
                            tested_pass.add(arc)
                        else:
                            tested_fail.add(arc)
                            ok = False
                    if ok:
                        a += len(ring)
                    else:
                        freed.update(ring)
                        if len(ring) == 3:
                            for (x, y) in back_arcs_of(ring, arrows):
                                if arc_passes(x, y) and arc_passes(y, x):
                                    embedded += 2
                                    break

                def allowed_not_failed(i, j):
                    return (i, j) not in tested_fail

                def realistic_resolve(family_set):
                    cands = cycles_among(family_set, out_nb, max_len, allowed_not_failed)
                    if not cands:
                        return 0
                    weights = []
                    for r in cands:
                        untested = 0
                        for arc in ring_arcs(r):
                            if arc not in tested_pass:
                                untested += 1
                        if pol == "count":
                            weights.append(len(r))
                        else:
                            weights.append(len(r) * p ** untested)
                    chosen = small_solve(cands, weights)
                    got = 0
                    for r in chosen:
                        ok = True
                        for arc in ring_arcs(r):
                            if not arc_passes(*arc):
                                ok = False
                        if ok:
                            got += len(r)
                    return got

                vals = {"a": a, "b1": a + embedded}
                if future < n_solve:
                    b2 = realistic_resolve(freed) if freed else 0
                    if freed:
                        cands = cycles_among(freed, out_nb, max_len, arc_passes)
                        b3 = sum(len(r) for r in small_solve(cands, [len(r) for r in cands])) if cands else 0
                    else:
                        b3 = 0
                    c = realistic_resolve(freed | (all_ids - matched))
                    vals["b2"] = a + b2
                    vals["b3"] = a + b3
                    vals["c"] = a + c
                    vals["a_solve"] = a
                for v in vals:
                    if v == "a_solve":
                        continue
                    sums[pol][v] += vals[v]
                    sqs[pol][v] += vals[v] ** 2
                if future < n_solve:
                    sums[pol].setdefault("a_solve", 0.0)
                    sums[pol]["a_solve"] += a
                    sqs[pol].setdefault("a_solve", 0.0)
                    sqs[pol]["a_solve"] += a * a
        n_used = {"a": n_futures, "b1": n_futures, "b2": n_solve, "b3": n_solve, "c": n_solve, "a_solve": n_solve}
        means = {pol: {v: sums[pol][v] / n_used[v] for v in sums[pol]} for pol in POLICIES}
        variances = {pol: {v: max(0.0, sqs[pol][v] / n_used[v] - means[pol][v] ** 2) for v in sums[pol]}
                     for pol in POLICIES}
        result["per_p"][p] = {"n_used": n_used, "exact": exact, "exact_rec": exact_rec, "mean": means, "var": variances,
                              "plan_sizes": {pol: sum(len(r) for r in plans[pol]) for pol in POLICIES},
                              "plan_n3": {pol: sum(1 for r in plans[pol] if len(r) == 3) for pol in POLICIES}}
    result["seconds"] = time.time() - t0
    return result


if __name__ == "__main__":
    n_pools = int(sys.argv[1])
    n_families = int(sys.argv[2])
    n_futures = int(sys.argv[3])
    n_solve = int(sys.argv[4])
    p_list = [float(x) for x in sys.argv[5].split(",")]
    out_path = sys.argv[6]
    tissue = float(sys.argv[7]) if len(sys.argv) > 7 else 0.89
    generator = sys.argv[8] if len(sys.argv) > 8 else "repo"
    start = time.time()
    jobs = [(seed, n_families, n_futures, n_solve, tissue, generator, p_list) for seed in range(n_pools)]
    with ProcessPool(10) as pp:
        results = pp.map(mc_pool, jobs)
    seconds = time.time() - start
    print(f"MC: generator={generator} tissue={tissue} pools={n_pools} families={n_families} "
          f"futures(a,b1)={n_futures} futures(b2,b3,c)={n_solve} p={p_list} runtime={seconds:.1f}s")
    with open(out_path, "w") as f:
        json.dump({"n_pools": n_pools, "n_families": n_families, "n_futures": n_futures, "n_solve": n_solve,
                   "tissue": tissue, "generator": generator, "seconds": seconds, "p_list": p_list,
                   "results": results}, f, default=str)
