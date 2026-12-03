"""Checks that our hand-written ExactSolver and the IlpSolver always agree.

This is the "correctness evidence" slide: on many random pools, two completely different
methods find plans with the same value. If they ever disagree, one of them has a bug.

saidman_benchmark is the "validity evidence" slide: our realistic pools (make_realistic_pool)
give about the same transplant counts as a published study, Saidman et al. (2006), Table 6.

We compare the VALUE of the plans, not the plans themselves: two different plans
can both be the best (e.g. (1, 4) + (2, 3) and (1, 4) + (3, 5) are both worth 1.44 at p = 0.6).
"""

from pool import make_pool, make_realistic_pool, US_BLOOD_MIX, INDIA_BLOOD_MIX
from rings import find_rings, plan_value
from exact import ExactSolver
from ilp import IlpSolver

P_VALUES_TO_TEST = [1.0, 0.7]

# Two values closer than this count as equal. Decimal numbers on a computer are not exact,
# so 1.44 and 1.4400000000000002 should not count as a mismatch.
TOLERANCE = 1e-9

# Saidman et al. (2006), Transplantation 81(5):773-782, Table 6: the average number of
# transplants per pool at p = 1, over 500 simulated pools. Key = number of families.
# Each value is (2-way swaps only, 2-way and 3-way rings).
SAIDMAN_TABLE_6 = {
    25: (8.86, 11.272),
    100: (49.768, 59.78),
}


def compare(n_pools, n_families):
    """Compare both solvers on n_pools random pools. Returns the number of pools where they disagree.

    Keep n_families small (about 10): ExactSolver tries every combination, so it gets very slow.
    """
    exact_solver = ExactSolver()
    ilp_solver = IlpSolver()
    mismatches = 0

    print(f"Comparing ExactSolver and IlpSolver on {n_pools} random pools of {n_families} families")
    print()

    for seed in range(n_pools):
        pool = make_pool(n_families, seed)
        rings = find_rings(pool, 3)

        pool_agrees = True
        line = f"Pool {seed:3d} ({len(rings):3d} rings):"

        for p in P_VALUES_TO_TEST:
            # Give each solver its own copy of the list, so neither can affect the other.
            exact_value = plan_value(exact_solver.solve(list(rings), p), p)
            ilp_value = plan_value(ilp_solver.solve(list(rings), p), p)

            line = line + f"   p={p:.1f}  exact {exact_value:6.3f}  ilp {ilp_value:6.3f}"
            if abs(exact_value - ilp_value) > TOLERANCE:
                pool_agrees = False

        if pool_agrees:
            line = line + "   agree"
        else:
            line = line + "   MISMATCH"
            mismatches = mismatches + 1
        print(line)

    print()
    if mismatches == 0:
        print(f"Summary: the two solvers agree on all {n_pools} pools.")
    else:
        print(f"Summary: the two solvers DISAGREE on {mismatches} of {n_pools} pools.")
    return mismatches


def transplants_at_p_one(pool, solver):
    """Return two numbers for one pool at p = 1: the most transplants with 2-way swaps only,
    and the most transplants when 3-way rings are allowed too."""
    all_rings = find_rings(pool, 3)
    two_way_rings = []
    for ring in all_rings:
        if len(ring) == 2:
            two_way_rings.append(ring)

    # At p = 1 a ring of size k is worth exactly k, so plan_value counts the transplants.
    two_way_total = plan_value(solver.solve(two_way_rings, 1.0), 1.0)
    three_way_total = plan_value(solver.solve(all_rings, 1.0), 1.0)
    return two_way_total, three_way_total


def average_transplants(n_families, n_pools, blood_mix, solver):
    """Make n_pools realistic pools (seeds 0, 1, 2, ...) and return the average 2-way
    and 2+3-way transplants per pool at p = 1."""
    two_way_sum = 0
    three_way_sum = 0
    for seed in range(n_pools):
        pool = make_realistic_pool(n_families, seed, blood_mix)
        two_way_total, three_way_total = transplants_at_p_one(pool, solver)
        two_way_sum = two_way_sum + two_way_total
        three_way_sum = three_way_sum + three_way_total
    return two_way_sum / n_pools, three_way_sum / n_pools


def percent_gain(new_value, old_value):
    """How many percent bigger new_value is than old_value."""
    return 100 * (new_value - old_value) / old_value


def saidman_benchmark(n_pools):
    """Check make_realistic_pool against the published numbers in Saidman et al. (2006).

    For pools of 25 and 100 families with the US blood mix, print our average transplants
    at p = 1 next to the paper's Table 6. Then do the same for the India blood mix, where
    there is no published table. Returns a list of dicts, one per row printed.

    If our numbers land close to the paper's, our generator builds pools like theirs,
    which is good evidence that the pools we run our experiment on are realistic.
    """
    solver = IlpSolver()
    results = []

    print(f"Benchmark: our realistic pools vs Saidman et al. (2006) Table 6 "
          f"({n_pools} pools each, p = 1)")
    print()
    print(f"{'pool':<20}{'2-way':>8}{'paper':>8}{'2+3-way':>10}{'paper':>8}{'3-way gain':>12}{'paper':>8}")

    for n_families in [25, 100]:
        two_way, three_way = average_transplants(n_families, n_pools, US_BLOOD_MIX, solver)
        paper_two_way, paper_three_way = SAIDMAN_TABLE_6[n_families]
        gain = percent_gain(three_way, two_way)
        paper_gain = percent_gain(paper_three_way, paper_two_way)
        name = f"US, {n_families} families"
        print(f"{name:<20}{two_way:>8.2f}{paper_two_way:>8.2f}{three_way:>10.2f}{paper_three_way:>8.2f}"
              f"{gain:>11.1f}%{paper_gain:>7.1f}%")
        results.append({"blood_mix": "US", "n_families": n_families, "two_way": two_way,
                        "three_way": three_way, "gain": gain, "paper_two_way": paper_two_way,
                        "paper_three_way": paper_three_way, "paper_gain": paper_gain})

    for n_families in [25, 100]:
        two_way, three_way = average_transplants(n_families, n_pools, INDIA_BLOOD_MIX, solver)
        gain = percent_gain(three_way, two_way)
        name = f"India, {n_families} families"
        print(f"{name:<20}{two_way:>8.2f}{'-':>8}{three_way:>10.2f}{'-':>8}{gain:>11.1f}%{'-':>8}")
        results.append({"blood_mix": "India", "n_families": n_families, "two_way": two_way,
                        "three_way": three_way, "gain": gain})

    print()
    print("India has no published table: those rows use Saidman's US sensitisation numbers")
    print("with the Indian blood mix (Agrawal et al. 2014).")
    return results


if __name__ == "__main__":
    compare(100, 10)
    print()
    print()
    # 100 pools takes about 30 seconds. The paper used 500 pools: saidman_benchmark(500).
    saidman_benchmark(100)
