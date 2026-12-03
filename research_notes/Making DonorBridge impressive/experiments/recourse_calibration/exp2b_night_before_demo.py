"""Night-before failure demo: one concrete small pool where one arc fails and a re-solve recovers pairs.

Searches repo pools make_pool(n, seed) for a plan (picked at p = 0.8 by k p^k) that contains a
3-ring with a back-arc, fails the one ring arc that is NOT part of the embedded 2-cycle, and
re-solves (max count) over: (i) only the 3 freed families, (ii) freed + unmatched families.
Every other arc is assumed to pass, so the story is deterministic and easy to tell on stage.
"""

import sys

from common import make_pool, find_rings, solve_kpk, plan_value, back_arcs_of, small_solve


def ring_arcs(ring):
    return [(ring[i], ring[(i + 1) % len(ring)]) for i in range(len(ring))]


def cycles_among(family_set, arrows, failed_arc):
    ids = sorted(family_set)
    found = []
    for a in ids:
        for b in ids:
            if a < b and (a, b) in arrows and (b, a) in arrows and failed_arc not in [(a, b), (b, a)]:
                found.append((a, b))
    for a in ids:
        for b in ids:
            for c in ids:
                if a < b and a < c and b != c:
                    arcs = [(a, b), (b, c), (c, a)]
                    if all(x in arrows for x in arcs) and failed_arc not in arcs:
                        found.append((a, b, c))
    return found


def find_demo(n_families, p=0.8, max_seed=3000, want_full_recovery=True):
    for seed in range(max_seed):
        pool = make_pool(n_families, seed)
        rings = find_rings(pool, 3)
        plan = solve_kpk(rings, p)
        if len(plan) < 2:
            continue
        for ring in plan:
            if len(ring) != 3:
                continue
            embedded = back_arcs_of(ring, pool.arrows)
            if len(embedded) != 1:
                continue
            x, y = embedded[0]
            # the ring arc that is not x->y
            for arc in ring_arcs(ring):
                if arc == (x, y):
                    continue
                failed_arc = arc
                matched = set()
                for r in plan:
                    matched.update(r)
                unmatched = set(f.id for f in pool.families) - matched
                freed = set(ring)
                inner = small_solve(cycles_among(freed, pool.arrows, failed_arc),
                                    [len(r) for r in cycles_among(freed, pool.arrows, failed_arc)])
                cands = cycles_among(freed | unmatched, pool.arrows, failed_arc)
                full = small_solve(cands, [len(r) for r in cands])
                recovered_full = sum(len(r) for r in full)
                if (not want_full_recovery) or recovered_full >= 3:
                    return seed, pool, plan, ring, failed_arc, inner, full, unmatched
    return None


if __name__ == "__main__":
    n_families = int(sys.argv[1]) if len(sys.argv) > 1 else 10
    found = find_demo(n_families)
    if found is None:
        print("no demo found")
        sys.exit()
    seed, pool, plan, ring, failed_arc, inner, full, unmatched = found
    print(f"Pool: make_pool({n_families}, seed={seed})")
    for f in pool.families:
        print(f"  family {f.id}: patient {f.patient_blood}, donor {f.donor_blood}")
    print("Arrows:", sorted(pool.arrows))
    print(f"Plan picked at p = 0.8 (k p^k): {plan}  -> expected {plan_value(plan, 0.8):.3f}, "
          f"{sum(len(r) for r in plan)} transplants if every test passes")
    print(f"Ring {ring} has back-arc(s) giving embedded 2-cycle(s): {back_arcs_of(ring, pool.arrows)}")
    print(f"Night before: crossmatch on arrow {failed_arc} comes back positive -> ring {ring} is cancelled")
    print(f"  No recourse: {sum(len(r) for r in plan) - 3} transplants go ahead (lose 3)")
    print(f"  Re-solve over the 3 freed families only: {inner} -> recovers {sum(len(r) for r in inner)}")
    print(f"  Re-solve over freed + unmatched families {sorted(set(ring) | unmatched)}: {full} "
          f"-> recovers {sum(len(r) for r in full)}")
