"""How sure are we about p*? Two slower checks, kept out of main.py so main stays quick.

1. Binary search on the same 20 pools as main.py: test the middle p, keep the half
   that holds p*, repeat 9 times.
2. The formula p* = 2/3 + 5 / (3 x gain at p = 1) on 10 batches of 20 new pools
   (seeds 0 to 199), to show how much p* moves when the pools change.

Run:  uv run python kidney_swap/p_star_checks.py     (slow: about half an hour)
"""

from pool import make_pool
from ilp import IlpSolver
from sweep import gain_at, find_crossover_by_binary_search, crossover_from_gain_at_one


def check_p_star(n_families, n_pools, n_batches):
    # 1. Binary search on the same pools as main.py (seeds 0, 1, 2, ...).
    pools = []
    for seed in range(n_pools):
        pools.append(make_pool(n_families, seed))
    search_p = find_crossover_by_binary_search(pools, IlpSolver())
    if search_p is None:
        print("Binary search: 3-way rings never reach the 5% bar.")
    else:
        print(f"Binary search (9 halvings): p* is just below {search_p:.4f}")

    # 2. The formula on several batches of new pools.
    print(f"Checking {n_batches} batches of {n_pools} pools for the range of p*...")
    batch_answers = []
    for batch in range(n_batches):
        batch_pools = []
        for seed in range(batch * n_pools, (batch + 1) * n_pools):
            batch_pools.append(make_pool(n_families, seed))
        batch_gain = gain_at(batch_pools, 1.0, IlpSolver())
        batch_p = crossover_from_gain_at_one(batch_gain)
        if batch_p is not None:
            batch_answers.append(batch_p)
            print(f"  batch {batch}: p* = {batch_p:.3f}")
    if len(batch_answers) > 0:
        print(f"Across {len(batch_answers)} batches, p* ranged from {min(batch_answers):.3f} "
              f"to {max(batch_answers):.3f}.")


if __name__ == "__main__":
    check_p_star(100, 20, 10)
