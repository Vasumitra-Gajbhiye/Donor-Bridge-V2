# DonorBridge: How to code each file

Read [SimplePlan.md](../SimplePlan.md) first for the why. This file covers the how: who writes what, in what order, and how to check your work.

## Who owns what

| Person | Files | Size of the job |
| --- | --- | --- |
| **Lead** | `ilp.py`, `compare_solvers.py`, `main.py`, `timing.py` | Medium. Also merges PRs and unblocks people. |
| **Generator** | `pool.py` | Medium |
| **Matching** | `rings.py`, `demo.py` | Medium |
| **Heuristics** | `greedy.py`, `exact.py` | Medium-large (the recursion in `exact.py` is the hardest part of the project) |
| **Simulation** | `sweep.py` | Medium-large |

All code goes in one flat folder, `kidney_swap/`. Nobody edits someone else's file. If you need a change in another file, ask its owner.

## Order of work

```text
Step 0  Lead          create kidney_swap/ and merge this plan into main   (DONE)
Step 1  Matching      ring_value + plan_value in rings.py, push straight away (everyone imports them)
Step 2  in parallel:  Generator   -> pool.py
                      Matching    -> find_rings in rings.py
                      Heuristics  -> greedy.py, then exact.py
                      Lead        -> ilp.py
                      Simulation  -> find_crossover, print_table, save_chart, then run_sweep
Step 3  Matching      demo.py           (needs pool, rings, greedy, exact)
        Lead          compare_solvers.py, then main.py   (needs everything)
Step 4  Everyone      check_all.py is green -> run main.py with 100 families -> read the chart -> deck
```

## How to check your work

Every file has a check script. Run it as often as you like:

```bash
uv run python simple_plan/checks/check_pool.py      # Generator
uv run python simple_plan/checks/check_rings.py     # Matching
uv run python simple_plan/checks/check_greedy.py    # Heuristics
uv run python simple_plan/checks/check_exact.py     # Heuristics
uv run python simple_plan/checks/check_ilp.py       # Lead
uv run python simple_plan/checks/check_sweep.py     # Simulation
uv run python simple_plan/checks/check_demo.py      # Matching
uv run python simple_plan/checks/check_lead.py      # Lead (compare_solvers.py + main.py)
uv run python simple_plan/checks/check_all.py       # everything, in order
```

- **PASS** means that part is right.
- **FAIL** comes with a sentence saying what is wrong, and often how to fix it. Fix failures from the top down.
- **SKIP** means the check needs someone else's file first. It is not your fault.

The checks don't depend on each other's code wherever possible. For example, `check_rings.py` uses its own fake pool, so Matching never waits for Generator. Your file is done when its check says "All N checks passed".

## Rules for everyone

- Use plain loops, `if`s, functions and small classes. No inheritance, no decorators, no lambdas you can't explain.
- Use long, clear names. Comment anything a classmate might not get on first read.
- Names must match this file exactly (`make_pool`, `find_rings`, `solve`, ...), because other files import them.
- End each file with a small demo you can run alone:
  ```python
  if __name__ == "__main__":
      print(can_give("O", "A"))   # try things out here
  ```
- Run with `uv run python kidney_swap/<file>.py`. Never `pip install`.
- Git: branch `simple/<role>` from `main`, commit often, and open a PR when your check passes. The Lead merges.

## The worked example (used by every check)

Six families, as (patient blood, donor blood):

| Family | 1 | 2 | 3 | 4 | 5 | 6 |
| --- | --- | --- | --- | --- | --- | --- |
| Patient | A | O | B | B | B | B |
| Donor | B | B | O | O | B | AB |

- **Arrows** (i → j means i's donor can give to j's patient): (1,4) (1,6) (2,3) (2,4) (2,5) (2,6) (3,1) (3,2) (3,4) (3,5) (3,6) (4,1) (4,2) (4,6) (5,3) (5,4) (5,6)
- **Rings:** (1,4) (2,3) (2,4) (3,5) (2,3,4) (2,5,3) (2,5,4)
- **p = 1.0:**
  - Greedy takes (2,3,4) → 3 transplants.
  - Exact takes (1,4) + (2,5,3) → 5 transplants.
- **p = 0.6:**
  - The best plan is two swaps, e.g. (1,4) + (2,3), worth 1.44.
  - The count-picked plan (1,4) + (2,5,3) is worth only 1.37.

---

## `rings.py` (Matching): do Step 1 first

### Step 1: two tiny functions (push these within the first hour)

```python
def ring_value(ring, p):
    # A ring of size k only happens if all k final tests pass: k * p^k expected transplants
    ...

def plan_value(plan, p):
    # Sum of ring_value over every ring in the plan. An empty plan is worth 0.
    ...
```

### Step 2: `find_rings(pool, max_len)`

- **Input:**
  - `pool.families`, a list of objects with `.id`
  - `pool.arrows`, a set of `(i, j)` tuples
  - `max_len`, which is 2 or 3
- **Output:** a list of tuples. List all 2-way swaps first, then all 3-way rings (only if `max_len >= 3`).
- **Each ring is listed once, starting from its smallest id.** `(2, 5, 3)`, `(5, 3, 2)` and `(3, 2, 5)` are the same ring, so keep only `(2, 5, 3)`.
- **Direction matters.** `(2, 5, 3)` means 2→5→3→2. `(2, 3, 5)` would be 2→3→5→2, which is a different ring and might not exist.
- Get the ids from the families (`ids = [f.id for f in pool.families]`). Don't assume they are 1..n.

```python
ids = [family.id for family in pool.families]
rings = []

# 2-way swaps: a gives to b AND b gives to a
for a in ids:
    for b in ids:
        if a < b and ...:          # a < b so each swap appears once
            rings.append((a, b))

# 3-way rings: a -> b -> c -> a, with a the smallest id
if max_len >= 3:
    for a in ids:
        for b in ids:
            # Tip: test (a, b) in pool.arrows here, before the third loop. It makes it ~10x faster.
            for c in ids:
                ...
```

Common mistakes:
- Checking `a < b < c`. That loses rings like `(2, 5, 3)`. You want `a` smaller than both `b` and `c`, and `b != c`.
- Writing an arrow test backwards.

### Extra: back-ups inside 3-way rings (upgrade B5)

In the ring `(a, b, c)`, if the reverse arrow `b → a` also exists, `(a, b)` is a 2-way swap hiding inside the ring (a "back-arc"). If `c` drops out, that swap can still go ahead.

- `count_back_arcs(ring, arrows)` counts the reverse arrows `(b, a)`, `(c, b)` and `(a, c)` that are in `arrows` (0 to 3). A 2-way swap has 0.
- `ring_value_with_backup(ring, p, arrows)` uses if/elif on that count. A 2-way swap stays `2 * p ** 2`. A 3-way ring is `3p³` plus the back-up part: `2p²(1 − p²)` for 1 back-arc, `2(2p² − 3p⁴ + p⁵)` for 2, `2(3p² − 6p⁴ + 3p⁵)` for 3. At p = 0.8 that is 1.536, 1.997, 2.294 and 2.427.
- `plan_value_with_backup(plan, p, arrows)` adds those up.

`ring_value` and `plan_value` are unchanged.

### `demo.py` (Step 3): the live demo for the talk

Build the 6-family example with `Family` and `Pool` from `pool.py`, typing the arrows in by hand. Then print, in readable sentences:

1. The families.
2. The rings from `find_rings`.
3. At p = 1.0: greedy's plan with `GreedySolver`, and the exact plan with `ExactSolver`, each with `plan_value`.
4. The same at p = 0.6.

Make the output easy to read on a projector. It must contain the words "Greedy" and "Exact" and the ring tuples.

#### Extra: the night before (upgrade B6)

`night_before_story()` plays out one failure on the example and returns the numbers as a dict; `demo_night_before()` prints them, and runs at the end of the demo:

1. Exact's plan at p = 1.0 is (1, 4) + (2, 5, 3): 5 transplants.
2. The night before, the test on arrow 5 → 3 (`FAILED_ARROW`) fails, so ring (2, 5, 3) is cancelled: 2 transplants left.
3. Re-solve: families 2, 3, 5 and 6 (everyone not in a ring that still goes ahead) try again without that arrow. `ExactSolver` finds (2, 3), so 4 transplants go ahead instead of 5.
4. `simulate_night_before` (from `sweep.py`) plays out 1,000 random nights for the plan at p = 0.8 and prints how many nights ended with 0, 2, 3 or 5 transplants. The average (2.91) sits next to the formula (2.82).

---

## `pool.py` (Generator)

### Constants at the top

```python
BLOOD_GROUPS = ["O", "A", "B", "AB"]
INDIA_BLOOD_MIX = {"O": ..., "A": ..., "B": ..., "AB": ...}   # fractions that add up to 1.0
TISSUE_PASS_CHANCE = 0.89    # docs/original_plan.md: crossmatch is positive ~11% of the time for unrelated pairs
```

Take the blood mix from Agrawal et al. (2014), the 10,000-donor study linked in [docs/original_plan.md](../docs/original_plan.md). Write the source in a comment.

### What to write

1. **`can_give(donor, patient)`** returns True or False.
   - O gives to everyone.
   - A gives to A and AB.
   - B gives to B and AB.
   - AB gives only to AB.

   A small dict is the easiest way:
   ```python
   GIVES_TO = {"O": ["O", "A", "B", "AB"], "A": [...], ...}
   ```
2. **`class Family`** with `__init__(self, id, patient_blood, donor_blood)`, which stores all three.
3. **`class Pool`** with `__init__(self, families, arrows)`, which stores `self.families` (a list) and `self.arrows` (a set of `(i, j)`).
4. **`make_pool(n, seed)`** returns a `Pool` with exactly `n` families, ids `1..n`.

```python
def make_pool(n, seed):
    rng = random.Random(seed)    # use rng everywhere below, never plain random.xxx()
    groups = list(INDIA_BLOOD_MIX.keys())
    weights = list(INDIA_BLOOD_MIX.values())

    families = []
    while len(families) < n:
        patient = rng.choices(groups, weights)[0]
        donor = rng.choices(groups, weights)[0]
        # The family only needs a swap if its own donor CAN'T give to its own patient:
        # either the blood doesn't match, or it matches but the tissue test fails.
        ...
        families.append(Family(len(families) + 1, patient, donor))

    arrows = set()
    # for every pair of different families i, j:
    #     if i's donor can give to j's patient by blood, AND a tissue roll passes
    #     (rng.random() < TISSUE_PASS_CHANCE), add (i.id, j.id)
    ...
    return Pool(families, arrows)
```

Why tissue matters: without it, no 3-way ring can ever form, because only O donors can reach O patients.

### Extra: two tissue chances (upgrade B3)

The tissue chance does two different jobs, so it is split in two:

```python
OWN_PAIR_TISSUE_PASS_CHANCE = 0.89   # own donor -> own patient: decides who JOINS the pool
TISSUE_PASS_CHANCE = 0.89            # donor of i -> patient of j: decides which ARROWS exist

def make_pool(n, seed, arrow_pass_chance=TISSUE_PASS_CHANCE):
    # the "who joins" test uses OWN_PAIR_TISSUE_PASS_CHANCE
    # the arrow test uses arrow_pass_chance
```

`make_pool(n, seed)` gives exactly the same pools as before. `make_pool(n, seed, 0.5)` keeps the same families but draws fewer arrows (a sparser pool, like one with many highly sensitised patients). Changing the single old constant instead would also change who joins, which mixes up two effects.

### Extra: realistic pools (upgrade B4)

`make_realistic_pool(n, seed, blood_mix=US_BLOOD_MIX)` builds pools the way Saidman et al. (2006) did, using their US numbers (Table 5) as constants at the top of `pool.py`:

```python
US_BLOOD_MIX = {"O": 0.4814, "A": 0.3373, "B": 0.1428, "AB": 0.0385}
PRA_BANDS = [("low", 0.7019, 0.05), ("medium", 0.2000, 0.45), ("high", 0.0981, 0.90)]
#            (band, share of patients, chance a crossmatch with a random donor FAILS)
FEMALE_PATIENT_SHARE = 0.4090
SPOUSE_DONOR_SHARE = 0.4897
WIFE_FROM_HUSBAND_PASS_FACTOR = 0.75   # a wife passes her husband's crossmatch 0.75x as often
```

- Each patient gets a PRA band. `Family` now has a fourth value, `crossmatch_fail_chance`, with a default of 0.11 so `Family(7, "A", "B")` still works.
- A family joins if the blood does not match, or if its own crossmatch fails (more likely for a wife with her husband as donor).
- Arrow i → j: blood must match, then a crossmatch roll that fails with patient j's `crossmatch_fail_chance`. High-PRA patients get very few arrows.

`make_pool` is unchanged.

---

## `greedy.py` (Heuristics)

```python
from rings import ring_value

class GreedySolver:
    def solve(self, rings, p):
        # 1. Sort rings by ring_value(ring, p), biggest first.
        #    Use sorted(..., reverse=True), NOT rings.sort(). sorted() leaves the input alone
        #    and keeps equal-valued rings in their original order (the check relies on that).
        # 2. Keep a set `used` of family ids already in the plan.
        # 3. Walk down the sorted list: if the ring shares no family with `used`, take it.
        # 4. Return the list of rings you took.
        ...
```

Greedy is fast but not always best. On the example at p = 1.0 it gets 3 transplants where 5 are possible. That's the demo's punchline.

## `exact.py` (Heuristics): the hand-written exact solver

The idea: for each ring in turn, either **skip it** or **take it** (only if it doesn't clash). Try both, keep the better one. The recursion does the bookkeeping.

```python
from rings import ring_value

class ExactSolver:
    def solve(self, rings, p):
        self.rings = rings
        self.p = p
        best_value, best_plan = self.best_from(0, [])
        return best_plan

    def best_from(self, start, used):
        """Best (value, plan) using only rings[start:], given families in `used` are taken."""
        if start == len(self.rings):
            return 0, []                       # no rings left: nothing to add

        # Option 1: skip this ring
        skip_value, skip_plan = self.best_from(start + 1, used)

        ring = self.rings[start]
        # If the ring clashes with `used`, skipping is the only option -> return it
        ...
        # Option 2: take this ring -> recurse with its families added to `used`,
        #           then add ring_value(ring, self.p) to that value and put ring in front of that plan
        ...
        # Return whichever option is worth more
        ...
```

This tries a huge number of combinations, so it's only for small pools (up to about 15 families). That's fine: its job is to prove the ILP is right.

Extra credit: add a bound ("even if I took every remaining ring, could I beat the best so far? If not, stop"). That turns it into branch and bound. Only do this once the check passes.

---

## `ilp.py` (Lead)

The same problem, handed to a solver library. It is fast enough for 100 families (about 0.25 s per solve).

```python
import pulp
from rings import ring_value

class IlpSolver:
    def solve(self, rings, p):
        if len(rings) == 0:
            return []
        problem = pulp.LpProblem("pick_rings", pulp.LpMaximize)
        # one yes/no variable per ring
        x = [pulp.LpVariable(f"ring_{k}", cat="Binary") for k in range(len(rings))]
        # objective: total value of the chosen rings
        problem += pulp.lpSum(...)
        # one rule per family: at most one chosen ring contains it
        # (build a dict family -> list of that family's ring variables first, then add each rule once)
        ...
        problem.solve(pulp.HiGHS(msg=False))   # NOT the default CBC: it doesn't run on Apple-silicon Macs
        return [rings[k] for k in range(len(rings)) if x[k].value() > 0.5]
```

Upgrade B5 adds a second method, `solve_with_backup(rings, p, arrows)`: the same ILP, but each ring is scored with `ring_value_with_backup(ring, p, arrows)`. It is a separate method rather than a flag on `solve`, so `solve` stays exactly as it was.

## `compare_solvers.py` (Lead)

`compare(n_pools, n_families)` does the following:

- For each seed `0..n_pools-1`:
  - Make a pool and find its rings.
  - Solve with both `ExactSolver` and `IlpSolver` at p = 1.0 and p = 0.7.
  - Compare `plan_value`. Print one line per pool.
- Print a summary and **return the number of mismatches**.

This is the correctness evidence slide: "on 100 random pools, our hand-written solver and the ILP agree".

Upgrade B4 adds `saidman_benchmark(n_pools)`, the validity evidence slide. For pools of 25 and 100 families made with `make_realistic_pool` and the US blood mix, it prints the average transplants at p = 1 (2-way only, and 2+3-way) next to Saidman et al.'s Table 6 (kept in `SAIDMAN_TABLE_6`), then the same for the Indian blood mix. With 500 pools, like the paper, it gives 49.89 vs 49.77 and 59.84 vs 59.78 at 100 families. Helpers: `transplants_at_p_one(pool, solver)`, `average_transplants(n_families, n_pools, blood_mix, solver)`, `percent_gain(new_value, old_value)`.

## `main.py` (Lead)

```python
def main(n_families, n_pools):
    # 1. pools = [make_pool(n_families, seed) for seed in range(n_pools)]
    # 2. rows = run_sweep(pools, [1.0, 0.9, 0.8, 0.7, 0.6, 0.5], IlpSolver())
    # 3. print_table(rows)
    # 4. print("ANSWER: ...") using find_crossover(rows)
    # 5. os.makedirs("results", exist_ok=True); save_chart(rows, "results/sweep.png")
    # 6. tissue_sensitivity_table(ARROW_PASS_CHANCES, n_families, n_pools)   (upgrade B3)
    # 7. realistic_sweep(n_families, n_pools, IlpSolver()), print_table, find_crossover   (upgrade B4)
    # 8. run_backup_sweep(pools, P_VALUES, IlpSolver()), print_backup_table, find_backup_crossover   (upgrade B5)
    ...

if __name__ == "__main__":
    main(100, 20)      # about a minute
```

Upgrade B3 adds `tissue_sensitivity_table(arrow_pass_chances, n_families, n_pools)`. For each arrow chance in `ARROW_PASS_CHANCES = [0.89, 0.7, 0.5]` it makes the same seeds with `make_pool(n, seed, arrow_pass_chance)`, runs the sweep, and prints one line: the share of possible arrows that exist, 2-way and 3-way at p = 1, the gain, and p\*. With 100 families and 20 pools it prints p\* of about 0.82, 0.78 and 0.74: the sparser the pool, the more 3-way rings are worth.

Upgrade B4 adds `realistic_sweep(n_families, n_pools, solver)`: the same sweep on `make_realistic_pool(n, seed, INDIA_BLOOD_MIX)` pools, returning the rows. `main` prints them and a `REALISTIC POOLS:` line. With 100 families and 20 pools the 3-way gain at p = 1 is about 20% and p\* is about 0.74.

Upgrade B5 adds the back-up sweep on the same pools as the headline, printed with `print_backup_table(rows)` and a `WITH BACK-UPS:` line. With 100 families and 20 pools the 3-way gain grows as p falls (+18.8% at p = 0.8, +28.2% at p = 0.5), so there is no crossover. Only the 3-way side gets a back-up, so present it as an extra column, not the headline.

## `timing.py` (Lead): Big-O meets reality (upgrade C1)

One chart that explains why the real runs use the ILP. Run it with `uv run python kidney_swap/timing.py` (about 10 seconds).

- `time_solver(solver, rings, p)` runs `solver.solve` once and returns the seconds (`time.perf_counter()`).
- `timing_table(sizes, seeds)` makes `make_pool(size, seed)` for every size and seed, finds the rings, and times Greedy, Exact and the ILP at p = 0.8. Each row is the median over the seeds (`middle_value` sorts and takes the middle). Exact is only tried up to `EXACT_MAX_FAMILIES = 20`: Python cannot stop a solve halfway, and on 30 or more families one solve can run for minutes. A `RecursionError` is written as `"too deep"` instead of crashing.
- `print_timing_table(rows)` and `save_timing_chart(rows, "results/timing.png")` (log scale, so 0.01 ms and 1 s both fit).

Measured (seeds 0–4): Exact takes 0.03 ms at 10 families, 1 ms at 15 and 7 ms at 20, multiplying with each step. The ILP takes 0.7 s at 100 families (about 4,400 rings), and Greedy 2 ms, but Greedy is not always best.

---

## `sweep.py` (Simulation)

Four functions. Do the first three before `find_rings` exists, then `run_sweep`.

### `find_crossover(rows, threshold=5.0)`

Rows are ordered from p = 1.0 downwards.
- Find the first row whose `gain_by_expected` is below `threshold`.
- If it's the very first row, return its `p`.
- If no row is below, return `None`.
- Otherwise draw a straight line between that row and the one before it, and return the p where the line hits the threshold. With 9.3% at p = 0.8 and 3.5% at p = 0.7:
  ```text
  0.7 + 0.1 * (5 - 3.5) / (9.3 - 3.5) = 0.726
  ```

### `print_table(rows)`

Print one line per row, with p, the three totals and the gains. Use f-strings like `f"{row['p']:.1f}"` to line things up.

### `save_chart(rows, path)`

Draw three lines with `matplotlib.pyplot`: `two_way`, `three_by_count` and `three_by_expected` against `p`. Add axis labels, a legend and a title. Then call `plt.savefig(path)` and `plt.close()`.

### `run_sweep(pools, p_values, solver)`

Returns one row (a dict) per p, in the same order as `p_values`:

```python
{"p": 0.8, "two_way": ..., "three_by_count": ..., "three_by_expected": ...,
 "gain_by_count": ..., "gain_by_expected": ...}      # gains in percent
```

```python
from rings import find_rings, plan_value

# for each pool:
#     rings = find_rings(pool, 3)                        # once per pool
#     two_way_rings = only the rings of length 2
#     count_plan = solver.solve(rings, 1.0)              # picked by count: once per pool, same for every p
#     for each p:
#         add plan_value(solver.solve(two_way_rings, p), p)  to the two_way total for p
#         add plan_value(count_plan, p)                      to the three_by_count total for p
#         add plan_value(solver.solve(rings, p), p)          to the three_by_expected total for p
# then divide each total by len(pools), and compute
#     gain = (three - two_way) / two_way * 100     (use 0 when two_way is 0)
```

The key idea of the project:
- The count plan is **picked** with p = 1.0 (raw count) but **scored** with the real p.
- The expected plan is picked and scored with the real p.
- The gap between these two lines is the headline.

### Extra: the back-up sweep (upgrade B5)

`run_backup_sweep(pools, p_values, solver)` is a second sweep beside `run_sweep` (which is unchanged). For each pool and p it adds `plan_value(solver.solve(two_way_rings, p), p)` to the 2-way total and `plan_value_with_backup(solver.solve_with_backup(rings, p, pool.arrows), p, pool.arrows)` to the 3-way total. Each row is `{"p", "two_way", "three_with_backup", "gain_with_backup"}`.

`find_backup_crossover(rows, threshold=5.0)` copies each row's `gain_with_backup` into a `gain_by_expected` key and hands the copies to `find_crossover`, so the line-drawing logic is written only once.

### Extra: the night before (upgrade B6)

Our formula says a ring of k families is worth `k * p ** k` on average. These functions check that by playing it out:

- `ring_arrows(ring)` lists the arrows a ring uses: (2, 5, 3) uses 2 → 5, 5 → 3 and 3 → 2.
- `simulate_night_before(pool, plan, p, n_nights, seed)` uses `rng = random.Random(seed)`. Each night, every arrow in the plan passes its final test if `rng.random() < p`, and a ring adds `len(ring)` transplants only if all its arrows pass. It returns the list of transplants per night.
- `average(numbers)` is the plain average.
- `night_before_table(pools, p_values, solver, n_nights, seed)` picks the plan at each p (by expected value), then compares `plan_value` with the average over the nights. Each row is `{"p", "formula", "simulated", "difference"}`.

With the 20 sweep pools of 100 families and 1,000 nights, the simulated average is within 0.08 transplants of the formula at every p from 0.9 to 0.5. It takes about 90 seconds, so it runs in `web/export_results.py`, not in `main.py`.
