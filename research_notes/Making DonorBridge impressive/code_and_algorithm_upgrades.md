# Code, algorithm, testing and documentation upgrades for the DonorBridge backend (measured review)

All experiment scripts are in the session scratchpad, which is temporary; copy the folder somewhere durable if the team wants to rerun them:
`/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/` (shortened below to `EXP/`). Raw results are in `EXP/results/*.json` and the logs in `EXP/*.log`. No repo file was changed. Every script was run from the repo root with `uv run python <absolute path>`.

## 1. Code review of kidney_swap/*.py and simple_plan/checks/*.py: correctness, edge cases, clarity, hotspots

### Takeaway
The code is correct: all 51 checks pass, and 0 of 8,250 plans broke a rule. But it has one hard limit the team should know about and say out loud. `ExactSolver` recurses once per ring, so it crashes with `RecursionError` on any pool with more than about 1,000 rings. That means roughly 60 to 70 or more families, including the 100-family pools in `main.py`.

The most consequential finding is about the results, not the code. The "picked by count" line depends on how HiGHS breaks ties among equal-count plans. At p = 0.8, `gain_by_count` can be anything from −3.5% to +4.3% depending on the tie-break, and main.py reports −2.5%.

The other findings are small robustness gaps (`run_sweep([])` divides by zero, the ILP solve status is never checked, `find_crossover` silently assumes p goes downwards) and two performance hotspots in `exact.py`.

### Setup used for every measurement
- Machine: Apple M5 Pro (5 "Super" and 10 "Performance" cores), 24 GB RAM, macOS (Darwin 27.0).
- Software: Python 3.11.16, pulp 2.9.0, HiGHS 1.16.0 (via highspy), recursion limit 1000.
- Timing conditions: several experiments ran side by side (4 to 8 worker processes). Absolute times therefore include some contention. Comparisons inside one table were always run under the same conditions.
- Pools: always `make_pool(n, seed)` from the team's `pool.py`. Seeds are given in every table.

### Cited Findings
**Check suite**
- `uv run python simple_plan/checks/check_all.py` passes. It runs 8 scripts with 51 checks (rings 9, pool 10, greedy 6, exact 8, ilp 8, sweep 7, demo 1, lead 2), and the whole suite took 2.9 s wall time. — [simple_plan/checks/check_all.py](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/simple_plan/checks/check_all.py>) (run on 2026-12-02, branch `simple/ui`)

**Correctness**
- `ExactSolver` cannot run on the project's real pool size. `best_from(start + 1, used)` is called first, for the skip branch, so the recursion goes one level deeper per ring before any pruning happens ([exact.py:55](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/exact.py>)). `make_pool(100, 0)` has 5,349 rings, and `ExactSolver().solve` raised `RecursionError` after 0.3 ms. The first n at which all of seeds 0 to 4 have more than 1,000 rings is n = 71; their ring counts are 2,359, 1,193, 1,034, 1,270 and 4,299. — [EXP/edge_cases.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/edge_cases.py>)
- The `ExactSolver` docstring says "about 15 families or less". Measured at p = 0.8, it is in fact fine up to 25 families (median 0.23 s, worst 2.1 s), unreliable at 30, and fails at 40 (see section 2). — [exact.py:7](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/exact.py>); [EXP/bench_scaling.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_scaling.py>)
- `IlpSolver` never checks the solver status. It reads `ring_is_taken[k].value()` straight away ([ilp.py:56-63](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/ilp.py>)). If HiGHS stops early (a time limit, or an error), `.value()` can be `None` or not optimal, and nothing reports it. When run with a solver time limit, pulp exposes the status as `pulp.LpStatus[problem.status]` — [EXP/ilp200.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/ilp200.py>)
- **The most important finding: the "picked by count" line depends on how the solver breaks ties.**
  - At p = 1.0, three 2-way swaps and two 3-way rings both give 6 transplants, so many plans tie. In the 20 `main.py` pools, the ILP's p = 1.0 plans use 195 two-way and 191 three-way rings in total. Its plans for every p from 0.67 to 0.99 use 342 and 93. — [EXP/bench_pstar.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_pstar.py>), results/pstar.json
  - Re-solving each pool for the max-count plan with the fewest 3-way rings and with the most 3-way rings (same 20 pools, 21 s) gives this `gain_by_count`:

    | p | 1.0 | 0.9 | 0.8 | 0.7 | 0.6 | 0.5 |
    |---|---|---|---|---|---|---|
    | team ILP pick (what main.py reports) | 10.69% | 4.10% | −2.48% | −9.07% | −15.66% | −22.24% |
    | max count, fewest 3-way rings | 10.69% | 7.48% | 4.28% | 1.07% | −2.14% | −5.34% |
    | max count, most 3-way rings | 10.69% | 3.62% | −3.45% | −10.52% | −17.59% | −24.66% |

    — [EXP/count_tiebreak.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/count_tiebreak.py>), EXP/count_tiebreak.log
  - The "fewest 3-way" count plan is exactly as good as the expected-value plan for p ≥ 0.7. So the headline gap between "picked by count" and "picked by expected value" is real only for a count-planner that breaks ties toward 3-way rings. HiGHS's arbitrary choice happens to sit near that worst case.

**Edge cases** (all run on the real team code; [EXP/edge_cases.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/edge_cases.py>))
- n = 0: `make_pool(0, 1)` gives 0 families and 0 arrows. `find_rings` returns `[]`, and all three solvers return `[]`. OK.
- Single family: `make_pool(1, 1)` has no rings. OK.
- Negative n: `make_pool(-1, 1)` raises `ValueError: n must be zero or greater`. Good, deliberate behaviour.
- All-O complete pool (8 families, every arrow present): 140 rings. Greedy, Exact and ILP all score 8.0 at p = 1.0 and 2.88 at p = 0.6. OK.
- Pool with no arrows (O patients with A donors): 0 arrows, 0 rings. OK.
- `run_sweep([], [1.0], IlpSolver())` crashes with `ZeroDivisionError: float division by zero`, because `number_of_pools = len(pools)` is 0 ([sweep.py:120-123](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/sweep.py>)). A list holding one empty pool is fine (gain 0).
- `find_crossover` with rows in ascending p order returns 0.7 for the made-up rows `[{p: 0.7, gain: 3.5}, {p: 0.8, gain: 9.3}]`, which is wrong and raises no warning. The function assumes rows go "from p = 1.0 downwards", and its docstring says so ([sweep.py:11](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/sweep.py>)), but nothing checks it.
- p = 0: greedy returns `[(1, 4), (2, 3)]` and Exact and ILP return `[]`. All are worth 0, so this is harmless.

**Clarity and performance hotspots**
- `used` is a list. `used + list(ring)` copies it on every take ([exact.py:68](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/exact.py>)), and `family in used` is a linear scan.
- `most_we_could_add` rescans every remaining ring at every node ([exact.py:31](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/exact.py>)). cProfile on n = 25 (seeds 0 to 4, p = 0.8) puts 48% to 66% of self-time there, and 28% to 46% in `best_from`. — [EXP/profile_exact.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/profile_exact.py>)
- The bound is weak and only local. It compares "take" against the fully solved "skip" subtree. There is no global best-so-far, so the skip subtree is always explored in full. At the root, `most_we_could_add` overestimates the true optimum by 52% to 132% on average (n = 10 to 100). The LP relaxation overestimates it by only 0% to 1.4% on average (section 4). — [EXP/bench_quality.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_quality.py>)
- `find_rings` is not a hotspot. It takes 3.7 ms at n = 100 and 33 ms at n = 200 (median of seeds 0 to 4), which grows like n³, as expected from its three nested loops. The early `(a, b) in pool.arrows` check is already in place ([rings.py:67-68](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/rings.py>)). — [EXP/bench_scaling.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_scaling.py>)
- `run_sweep` solves the 2-way-only plan 6 times per pool, once per p ([sweep.py:112](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/sweep.py>)). Every 2-way swap is worth exactly 2p², so the best 2-way plan is the same for every p > 0. In 200 pools of 100 families, the ILP's 2-way plan size equalled networkx `max_weight_matching(maxcardinality=True)` every time (0 mismatches). — [EXP/bench_pstar.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_pstar.py>)
- Smaller items:
  - The greedy clash loop has no `break` ([greedy.py:30-32](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/greedy.py>)). This is harmless.
  - `Family.__init__(self, id, ...)` shadows the built-in `id` ([pool.py:31](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/pool.py>)). INSTRUCTIONS.md asks for that exact signature, so leave it.
  - The `check_ilp.py` failure hint still says `PULP_CBC_CMD(msg=False)` while the project mandates HiGHS ([check_ilp.py:24-25](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/simple_plan/checks/check_ilp.py>)). This is a stale hint, not a bug, and the checks must not be edited just to pass.
- Documentation drift:
  - INSTRUCTIONS.md says the ILP takes "about 0.25 s per solve" at 100 families. Measured: median 0.136 s and max 0.379 s (seeds 0 to 4, p = 0.8, 4 workers in parallel). Over all p from 0.5 to 1.0 on seeds 0 to 19 (8 workers in parallel), the mean was 0.648 s and the max 2.96 s. — [INSTRUCTIONS.md](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/simple_plan/INSTRUCTIONS.md>); EXP/results/scaling.json; EXP/results/pstar.json
  - `main.py` says "about a minute". `web/export_results.py` recorded 140.06 s for the same sweep (`"seconds": 140.06` in [web/data/results.js](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/data/results.js>)). Timed here, the team's `run_sweep` on the same 100 × 20 pools took 30.6 s with 260 ILP solves. It reproduced `results.js` exactly: two_way 43.5 / 35.235 / 27.84 …, crossover 0.8225806451612895. — [EXP/sweep_timing.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/sweep_timing.py>), EXP/sweep_timing.log
- An unmerged file exists: `kidney_swap/charts.py` (gain chart with the 5% bar and the crossover) sits only on branch `origin/simple/heuristics-charts` (commit 68b712d, 2026-12-02 00:59 +0530). It is not on `main`. — `git branch -a --contains 68b712d`

### Inferences
- The tie-breaking result changes the story, not just the code. "Picking by count loses transplants" should be stated as "picking by count with no rule for ties can lose up to about 10 points of gain at p = 0.7; a count-planner that prefers 2-way swaps among equal counts loses nothing at p ≥ 0.7 and only 2 to 5 points at p = 0.6 to 0.5."
  - The cleanest fix is a stated, tested tie-break rule in the count plan. One option is to solve the count plan with values `len(ring) - 0.001 * (len(ring) == 3)`, which means "max count, then fewest 3-way rings". Another is to report the band (best and worst tie-break).
  - This belongs to the Lead and Simulation (`run_sweep` in sweep.py builds the count plan). It is the highest-priority correctness item in this review.
- For the talk, the honest one-liner is: "Exact is our referee for small pools. It cannot even start on 100 families, because Python allows only 1,000 nested calls and a 100-family pool has about 5,000 rings. That is why the real runs use the ILP." It turns a bug into a Big-O teaching moment.
- Cheap robustness fixes, each a few readable lines in the owner's file:
  - `if len(pools) == 0: raise ValueError(...)` in `run_sweep`.
  - A status check in `IlpSolver.solve`.
  - A one-line guard in `ExactSolver.solve`: raise a clear `ValueError` when `len(rings) > 900`, with a message saying "use IlpSolver".
  - A comment or check in `find_crossover` that p goes downwards.
- None of these change any function name in INSTRUCTIONS.md, and all should keep the checks green. The checks never call `run_sweep([])` or pass ascending rows.

### Gaps
- The tie-breaking effect on `three_by_count` was measured only on the 20 `main.py` pools (seeds 0 to 19, 100 families). Other seeds and sizes were not tested.
- Timings were taken on one machine with parallel load, and were not repeated on a quiet machine. The relative orderings are robust (the same seeds and conditions apply within each table), but the absolute milliseconds will differ on a grader's laptop.

## 2. Measurements: runtime vs pool size, rings vs n, recursion nodes, simple fixes, greedy's gap

### Takeaway
"Big-O meets reality" in one picture:
- Greedy (sort + scan) takes 0.4 ms and the ILP 136 ms at 100 families.
- The team's exact recursion goes from microseconds at 10 families to over 60 s at 40 families, because its node count explodes: 13 nodes at n = 10, 6,444 at n = 20, 471,311 at n = 25, about 1.56 million at n = 30.
- Simple fixes help by constant factors only: a set gives 1.4 to 1.9×, sorting the rings by value gives 3 to 5×, and family-by-family branching up to about 35× on hard pools. No variant solved 4 of the 5 forty-family pools within 60 s.
- Greedy is never optimal at 100 families when p ≥ 0.7. Its average gap is 9% to 19% and its worst gap 20% to 32%.

### Cited Findings
**Rings vs pool size** (mean of seeds 0 to 4; [EXP/probe.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/probe.py>))

| n families | arrows | 2-way rings | 3-way rings | total rings | find_rings (ms) |
|---|---|---|---|---|---|
| 6 | 7.8 | 1.2 | 1.2 | 2.4 | 0.003 |
| 10 | 23.4 | 3.6 | 5.4 | 9.0 | 0.008 |
| 14 | 44.6 | 8.6 | 14.6 | 23.2 | 0.017 |
| 20 | 95.0 | 17.8 | 38.4 | 56.2 | 0.047 |
| 30 | 222.0 | 36.0 | 124.6 | 160.6 | 0.127 |
| 50 | 634.0 | 99.0 | 592.0 | 691.0 | 0.494 |
| 100 | 2,614.0 | 415.6 | 5,565.2 | 5,980.8 | 3.777 |
| 200 | 10,314.8 | 1,683.4 | 43,442.6 | 45,126.0 | 30.624 |

Going from 100 to 200 families multiplies arrows by about 3.9 (n²), 2-way rings by about 4.1 (n²), 3-way rings by about 7.8 (n³) and `find_rings` time by about 8.1 (n³).

**Runtime vs pool size** (p = 0.8; seeds 0 to 4; medians; each exact solve in its own process with a 60 s cap, plus about 5 s for start-up; [EXP/bench_scaling.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_scaling.py>), EXP/results/scaling.json, analysed by EXP/analyze_scaling.py)

| n | rings (median) | Greedy ms | ILP ms (median / max) | team Exact ms (median) | Exact worst ms | Exact finished (of 5) | Exact at p = 1.0 ms (median, finished) |
|---|---|---|---|---|---|---|---|
| 6 | 1 | <0.001 | 0.7 / 5.6 | 0.005 | <0.1 | 5 | 0.006 (5) |
| 8 | 5 | 0.001 | 0.8 / 7.4 | 0.012 | <0.1 | 5 | 0.017 (5) |
| 10 | 4 | 0.001 | 0.8 / 4.7 | 0.014 | 0.1 | 5 | 0.018 (5) |
| 12 | 13 | 0.002 | 1.3 / 4.9 | 0.038 | 0.2 | 5 | 0.052 (5) |
| 14 | 19 | 0.002 | 4.2 / 6.8 | 0.146 | 0.6 | 5 | 0.154 (5) |
| 16 | 21 | 0.002 | 4.1 / 4.5 | 0.236 | 7.8 | 5 | 0.315 (5) |
| 18 | 22 | 0.003 | 4.2 / 4.6 | 0.338 | 70.6 | 5 | 0.427 (5) |
| 20 | 40 | 0.004 | 4.7 / 6.2 | 2.84 | 195 | 5 | 2.59 (5) |
| 25 | 93 | 0.009 | 5.2 / 5.7 | 228 | 2,095 | 5 | 239 (5) |
| 30 | 135 | 0.013 | 5.8 / 8.0 | 1,170 | 18,590 | 4 (1 over 60 s) | 1,509 (4) |
| 40 | 372 | 0.037 | 8.6 / 15.8 | 2,392 | 2,392 | 1 (4 over 60 s) | 1,901 (1) |
| 50 | 570 | 0.056 | 11.5 / 36.0 | not run (stop rule) | | | |
| 100 | 4,405 | 0.423 | 136.3 / 379.0 | RecursionError after 0.3 ms | | | |
| 200 | 42,409 | 4.680 | 1,258.7 (1 of 5 finished; 4 killed after 65 s under parallel load) | | | | |

Re-run alone with HiGHS's own 240 s limit ([EXP/ilp200.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/ilp200.py>)), the 200-family ILP was Optimal in every case:

| seed | rings | p = 1.0 | p = 0.8 |
|---|---|---|---|
| 0 | 47,204 | 31.1 s | 25.4 s |
| 2 | 38,243 | 45.3 s | 51.9 s |

That is about 200 to 400 times slower than at 100 families, for twice the families.

**Recursion nodes in the team's ExactSolver** (calls to `best_from`; p = 0.8; seeds 0 to 4; medians; nodes counted only where a run finished within 15 s; EXP/results/scaling.json)

| n | nodes (median) | nodes (max) | bound prunes (median) | "clashes, so skip" returns (median) | calls to `most_we_could_add` (median) |
|---|---|---|---|---|---|
| 10 | 13 | 124 | 2 | 4 | 5 |
| 14 | 390 | 1,201 | 56 | 247 | 99 |
| 18 | 943 | 149,892 | 138 | 606 | 237 |
| 20 | 6,444 | 396,457 | 699 | 4,850 | 1,146 |
| 25 | 471,311 | 4,321,229 | 30,175 | 408,013 | 46,736 |
| 30 | 1,557,353 | 3,278,536 | 76,281 | 1,400,161 | 116,736 |

**Search tree on the 6-family worked example** ([EXP/tree_demo.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/tree_demo.py>))
- With 7 rings and no pruning, the skip/take tree has 2⁷ = 128 leaves (255 nodes).
- At p = 1.0, the team's search makes 27 calls with 6 bound prunes. Its plan is [(1, 4), (2, 5, 3)], worth 5.
- At p = 0.6, it makes 35 calls with 4 prunes. Its plan is [(2, 4), (3, 5)], worth 1.44.
- The script prints the tree with labels such as `take (2, 3, 4)  PRUNED: at most 3.00 <= skip 3.00`, which are ready for a slide.

**Simple fixes, before and after** (p = 0.8; seeds 0 to 4; median seconds and median nodes; all variants checked against the ILP on 40 pools × 3 p with 0 mismatches ([EXP/sanity.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/sanity.py>)); variant code in [EXP/exp_common.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/exp_common.py>))

The variants:
- V1: `used` is a set.
- V2: V1 plus the rings sorted by value, biggest first, before the search.
- V3b: V1 plus memoisation on (start, the used families that still appear in rings[start:]).
- V4: take-first branch and bound with a global best-so-far, seeded with greedy's value, with sorted rings.
- V5: family-by-family branching with best-so-far. This is the same idea as `fastExactSolve` in web/kidney.js.

| n | team (list) | V1 set | V2 set + sorted | V3b memo | V4 best-so-far | V5 family branching |
|---|---|---|---|---|---|---|
| 20 | 0.0028 s / 6,444 | 0.0021 s / 6,444 | 0.0012 s / 3,909 | 0.0022 s / 2,054 | 0.0030 s / 2,300 | 0.0016 s / 841 |
| 25 | 0.228 s / 471,311 | 0.158 s / 471,311 | 0.050 s / 147,936 | 0.098 s / 70,461 | 0.043 s / 12,998 | 0.011 s / 3,137 |
| 30 (4 of 5 finished) | 1.17 s | 0.73 s | 0.26 s | 0.66 s | 1.17 s | 0.66 s |
| 40 (1 of 5 finished, seed 2) | 2.39 s | 1.68 s | 0.75 s | 0.99 s | 2.46 s | 1.41 s |

The hardest finished pools, in seconds:

| Pool | team | V1 | V2 | V3b | V4 | V5 |
|---|---|---|---|---|---|---|
| n = 25, seed 0 (150 rings) | 2.095 | 1.394 | 0.461 | 0.766 | 0.519 | 0.059 |
| n = 30, seed 3 (170 rings) | 18.59 | 10.03 | 4.14 | 2.88 | 12.13 | 8.20 |

- n = 30 seed 0 (273 rings) and n = 40 seeds 0, 1, 3 and 4 went over 60 s for every variant.
- V3b raised `RecursionError` on n = 40 seed 4 (816 rings), because the memo wrapper adds a second stack frame per level.
- A plain memo on (start, frozenset(used)) barely helped. At n = 16, seed 0, it visited 13,502 nodes vs 18,613, but ran slower (0.0109 s vs 0.0067 s), so V3b uses the reduced key.

**Greedy's optimality gap** (gap = (ILP optimum − greedy) / ILP optimum. Pools whose optimum is 0 are excluded: 220 of 2,750 (pool, p) rows. Seeds 0 to 199 for n = 10 and 20, 0 to 99 for n = 50, 0 to 49 for n = 100; [EXP/bench_quality.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_quality.py>), analysed by EXP/analyze_quality.py; the whole run took 88 s.)

| n | p | pools | greedy optimal | mean gap | worst gap | greedy + drop-one local search: optimal / mean / worst |
|---|---|---|---|---|---|---|
| 10 | 1.0 | 158 | 75.9% | 6.64% | 57.1% | 82.3% / 4.15% / 40.0% |
| 10 | 0.8 | 158 | 74.7% | 8.76% | 62.5% | 81.0% / 5.84% / 45.5% |
| 20 | 1.0 | 198 | 41.4% | 12.13% | 50.0% | 51.0% / 7.96% / 50.0% |
| 20 | 0.8 | 198 | 37.9% | 15.77% | 50.0% | 47.0% / 11.30% / 50.0% |
| 20 | 0.6 | 198 | 85.4% | 3.06% | 33.3% | 97.0% / 0.41% / 25.0% |
| 50 | 1.0 | 100 | 9.0% | 12.35% | 26.7% | 14.0% / 8.86% / 22.7% |
| 50 | 0.8 | 100 | 6.0% | 17.14% | 32.7% | 9.0% / 13.53% / 32.7% |
| 100 | 1.0 | 50 | 0.0% | 9.12% | 20.5% | 6.0% / 6.85% / 15.9% |
| 100 | 0.9 | 50 | 0.0% | 12.40% | 22.0% | 2.0% / 10.12% / 18.4% |
| 100 | 0.8 | 50 | 0.0% | 15.84% | 24.0% | 2.0% / 13.56% / 24.0% |
| 100 | 0.7 | 50 | 0.0% | 19.47% | 32.5% | 2.0% / 17.19% / 29.7% |
| 100 | 0.6 | 50 | 64.0% | 1.97% | 9.5% | 96.0% / 0.19% / 5.3% |

- Drop-one local search takes 5 ms on average at n = 100 (max 18 ms).
- A drop-two version (n ≤ 50 only) does a little better: at n = 50, p = 0.8, greedy is optimal in 16% of pools and the worst gap is 26.5%.
- Greedy is close at p = 0.6 because 2-way swaps (0.72) are then worth more than 3-way rings (0.648), so greedy picks 2-way swaps first, which is nearly optimal.

**A smarter greedy rule closes most of the gap** (same pools and ILP optima; [EXP/greedy_variants.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/greedy_variants.py>)). Each cell is % optimal / mean gap / worst gap.

| n | p | team greedy (by value) | value, ties broken by fewest clashes | value / (1 + clashes) | ties broken by fewest clashes + drop-one |
|---|---|---|---|---|---|
| 20 | 1.0 | 41.4 / 12.13 / 50.0 | 66.2 / 4.51 / 25.0 | 82.3 / 2.12 / 25.0 | 67.2 / 4.27 / 25.0 |
| 20 | 0.8 | 37.9 / 15.77 / 50.0 | 57.1 / 8.71 / 40.0 | 58.6 / 2.76 / 29.4 | 57.6 / 8.41 / 40.0 |
| 50 | 1.0 | 9.0 / 12.35 / 26.7 | 33.0 / 5.35 / 25.0 | 60.0 / 2.41 / 15.4 | 35.0 / 5.11 / 25.0 |
| 50 | 0.8 | 6.0 / 17.14 / 32.7 | 18.0 / 11.52 / 40.0 | 17.0 / 3.31 / 12.0 | 19.0 / 11.25 / 40.0 |
| 100 | 1.0 | 0.0 / 9.12 / 20.5 | 16.0 / 4.47 / 13.2 | 54.0 / 1.29 / 5.7 | 18.0 / 4.04 / 10.3 |
| 100 | 0.8 | 0.0 / 15.84 / 24.0 | 0.0 / 12.88 / 22.9 | 10.0 / 2.33 / 5.5 | 2.0 / 12.41 / 22.9 |
| 100 | 0.6 | 64.0 / 1.97 / 9.5 | 92.0 / 0.39 / 5.3 | 92.0 / 0.39 / 5.3 | 96.0 / 0.20 / 5.3 |

"Clashes" here means the number of other rings that share at least one family with the ring.

### Inferences
- The chart the team should show plots runtime (log scale) against families for Greedy, Exact and ILP, using the runtime table above. Its punchline: Exact's line shoots up between 20 and 30 families and stops at 40 (timeouts) and at about 70 (RecursionError). Greedy and ILP stay flat-ish up to 100. The ILP also slows sharply, from 0.14 s at 100 families to 25 to 52 s at 200, which shows that a good library pushes the wall back rather than removing it. Plot the node-count table as a second line to show "2^R" explosion.
- Of the "simple fixes", list→set (hashing) and sort-before-branching are the two worth putting into `exact.py`. Both are a few readable lines, both are measurably faster (1.4 to 1.9× and a further 2 to 4×), and neither changes the function names or the shape of the recursion. Memoisation is a fine teaching demo, but on this problem it is not a clear win (higher memory use, deeper recursion).
- "value / (1 + clashes)" is the same idea as the course's knapsack "value-to-weight ratio" greedy criterion. Here the "weight" of a ring is how many other rings it blocks. It cuts greedy's mean gap at 100 families from 15.8% to 2.3% (p = 0.8) and from 9.1% to 1.3% (p = 1.0). That is a strong, course-shaped story ([33 Greedy_Algorithm.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/33 Greedy_Algorithm.ipynb>) sorts by `get_ratio(item) = value / weight`).
- Drop-one local search is cheap, but gives only about 2 to 4 percentage points. It is not worth a slide unless the team wants to mention "local search".

### Gaps
- Exact was not attempted at 50 and 100 families with longer limits. The stop rule was "3 or more of 5 seeds fail at the previous size", and 100 families fails instantly with RecursionError anyway.
- ILP at 200 families was timed on only 2 seeds when run alone (25 to 52 s). The other 3 seeds were measured only under parallel load, where they went over 65 s.

## 3. Upgrades that map onto course topics and stay beginner-readable (ranked)

### Takeaway
Rank the upgrades by demo value ÷ effort, with all evidence measured on this repo. Before any of them, fix the count-plan tie-break (item 0), because it moves the "picked by count" result by up to 10 points. Then:
1. Binary search for p*, with a proof that the gain is monotone.
2. A p* uncertainty band from independent seed batches.
3. The Big-O timing chart.
4. Two quick `exact.py` fixes (set + sort) and a clear limit message.
5. A brute-force third referee and property checker.
6. Greedy by "value per clash" (the knapsack ratio idea).
7. A search-tree recorder (Trees).
8. Solving the 2-way plan once in `run_sweep` (avoid repeated work).
9. A deque-based monthly simulation.
10. A DFS ring finder to test 4-way rings.

Memoisation and family branching are optional teaching extras.

### Cited Findings
**p* is a binary-search problem, and the gain is provably monotone**
- Monotonicity argument. A plan with a two-way swaps and b three-way rings is worth 2a·p² + 3b·p³ = p²(2a + 3pb). The 2-way-only optimum is 2p²·M, where M is the maximum number of disjoint swaps. So gain(p) = max over plans of (2a + 3pb)/(2M) − 1. Each term grows with p (b ≥ 0), so their maximum, and the sum over pools, never decreases as p rises. This is a derivation from [rings.py ring_value](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/rings.py>) and [sweep.py run_sweep](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/sweep.py>).
- Measured on the `main.py` pools (100 families, seeds 0 to 19, p = 1.00 down to 0.50 in steps of 0.01; 1,020 ILP solves, 102.6 s with 8 workers): the gain never increased as p fell (`monotone = True`). — [EXP/bench_pstar.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_pstar.py>), EXP/results/pstar.json

  | p | 1.00 | 0.95 | 0.90 | 0.85 | 0.83 | 0.82 | 0.80 | 0.75 | 0.70 | 0.67 | 0.66 and below |
  |---|---|---|---|---|---|---|---|---|---|---|---|
  | gain_by_expected (%) | 10.69 | 9.09 | 7.48 | 5.88 | 5.24 | 4.92 | 4.28 | 2.67 | 1.07 | 0.11 | 0.00 |

  The optimal plans use 342 two-way and 93 three-way rings in total for every p from 0.99 down to 0.67, and 435 two-way and 0 three-way rings from 0.66 down. So the gain is an exact straight line, (684 + 279p)/870 − 1, between p = 2/3 and 1. The jump at 2/3 is where a 3-way ring (3p³) becomes worth less than a 2-way swap (2p²), since 1.5p < 1.
- Binary search on [0.5, 1.0] with tolerance 0.001 took 9 probes (200 ILP solves including the 20 two-way solves; 22.9 s with 8 workers). It found p* in (0.82227, 0.82324]. The probes were 0.75 → 0.875 → 0.8125 → 0.84375 → 0.828 → 0.820 → 0.824 → 0.822 → 0.823. The closed form from the straight line gives p* = (1.05·870 − 684)/279 = 0.82258. `main.py`'s interpolated answer is 0.82258 (`"crossover": 0.8225806451612895` in [web/data/results.js](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/data/results.js>)), so interpolation happens to be exact here, because the line has no bend between 0.8 and 0.9.
- The course exercise is "Find the First True in a Sorted Boolean Array … return its index", together with a `binary_search(numerlist, low, high, item)` skeleton. — [27 Search_Algorithms.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/27 Search_Algorithms.ipynb>)

**p* uncertainty from independent seed batches** (binary search, tolerance 0.002; EXP/results/pstar.json)

| seeds | 0-19 | 20-39 | 40-59 | 60-79 | 80-99 | 100-119 | 120-139 | 140-159 | 160-179 | 180-199 | all 200 pooled |
|---|---|---|---|---|---|---|---|---|---|---|---|
| p* | 0.823 | 0.817 | 0.815 | 0.815 | 0.792 | 0.812 | 0.817 | 0.835 | 0.823 | 0.821 | 0.817 |

The 10 batches have mean 0.817, SD 0.011, range 0.792 to 0.835. The whole step (10 batches plus the pooled run) finished within the script's 398 s total.

**Solving the 2-way plan once per pool (upgrade #8)** ([EXP/sweep_timing.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/sweep_timing.py>), 100 families × seeds 0 to 19, p = 1.0 to 0.5)

| version | time | ILP solves | rows |
|---|---|---|---|
| team `run_sweep` | 30.6 s | 260 | |
| 2-way plan solved once (at p = 1.0) | 22.2 s | 160 | identical to the team's |

That is 38% fewer solves and 27% less time.

**Monthly simulation with a waiting queue (upgrade #9)**
- Setup: 10 new families a month for 36 months (360 arrivals), seeds 0 to 9. Each family is generated with `pool.py`'s joining rule, blood mix and tissue chance. The ILP picks by expected value at p. A ring goes ahead only if all its final tests pass; the outcomes are drawn up front, so every policy sees the same families and the same test results. A failed arrow is forgotten.
- Families never leave the queue; there is no death or drop-out.
- All 80 simulations took 5 s with 8 workers. — [EXP/bench_dynamic.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_dynamic.py>), EXP/bench_dynamic.log

| p | match every | rings up to | transplants in 36 months (mean) | mean wait of transplanted (months) | median wait | still waiting at the end (of whom O patients) | failed rings |
|---|---|---|---|---|---|---|---|
| 0.9 | 1 month | 2 | 166.4 | 2.24 | 0.15 | 193.6 (156.4) | 20.1 |
| 0.9 | 1 month | 3 | 175.0 | 2.00 | 0.35 | 185.0 (153.9) | 19.5 |
| 0.9 | 3 months | 2 | 166.6 | 3.62 | 2.00 | 193.4 (155.0) | 18.1 |
| 0.9 | 3 months | 3 | 173.4 | 3.24 | 1.80 | 186.6 (153.8) | 20.3 |
| 0.8 | 1 month | 2 | 165.2 | 2.44 | 0.70 | 194.8 (156.3) | 43.5 |
| 0.8 | 1 month | 3 | 173.7 | 2.39 | 0.80 | 186.3 (154.0) | 48.7 |
| 0.8 | 3 months | 2 | 161.6 | 4.23 | 2.20 | 198.4 (155.9) | 44.8 |
| 0.8 | 3 months | 3 | 166.8 | 3.91 | 2.10 | 193.2 (155.5) | 44.1 |

- In this dynamic setting, allowing 3-way rings adds +5.2% transplants at p = 0.9 and +5.1% at p = 0.8 when matching monthly. When matching every 3 months it adds +4.1% and +3.2%.
- Matching monthly instead of quarterly cuts the mean wait by about 1.2 to 1.8 months. Transplants stay equal or higher; the only case where quarterly is ahead is p = 0.9 with 2-way swaps only, by 0.2.
- About 154 to 156 of the roughly 190 families left waiting are O patients, who can only receive from O donors.

**DFS ring finder up to length L (upgrade #10)** ([EXP/bench_dfs_rings.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_dfs_rings.py>), EXP/bench_dfs_rings.log; [EXP/four_way_gain.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/four_way_gain.py>), EXP/four_way_gain.log)
- Agreement: `find_rings_up_to(pool, 3)` returns exactly the same set as the team's `find_rings(pool, 3)`, and `find_rings_up_to(pool, 4)` the same set as networkx `simple_cycles(length_bound=4)`. That held on 60 pools (n = 10, 20, 30; seeds 0 to 19), with 0 failures.
- Ring counts and times:

  | n (seed) | rings up to 3 | rings up to 4 (of which 4-way) | team find_rings | DFS, up to 3 | DFS, up to 4 |
  |---|---|---|---|---|---|
  | 30 (0) | 273 | 1,646 (1,373) | 0.2 ms | 0.3 ms | 2 ms |
  | 50 (0) | 744 | 7,596 (6,852) | 0.7 ms | 1.2 ms | 10 ms |
  | 100 (0) | 5,349 | 112,780 (107,431) | 4.0 ms | 12.9 ms | 292 ms |
  | 100 (1) | 3,285 | 60,494 (57,209) | 4.1 ms | 10.0 ms | 150 ms |

- Gain from also allowing 4-way rings (ILP on rings up to 4 vs up to 3):

  | pools | p = 1.0 | p = 0.9 | p = 0.8 | p = 0.7 |
  |---|---|---|---|---|
  | 50 families, seeds 0 to 19 | +1.12% (73 four-way rings used) | +0.63% (5 used) | +0.20% (5 used) | 0.00% (none used) |
  | 100 families, seeds 0 to 1 | +0.00% (12 used) | 0.00% | 0.00% | 0.00% |

  The 4-way ILP took 0.4 s at 50 families and about 15 s at 100 families. The full 100-family run (5 seeds) was stopped after about 10 minutes, so only 2 seeds are reported there.

**Course topics available to map onto** (read from the course notebooks)
- Hashing, from [28 Hashing.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/28 Hashing.ipynb>): "The average-case performance for lookups in sets and dictionaries is O(1)." [20 Algorithm_Efficency_original.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/20 Algorithm_Efficency_original.ipynb>) contrasts a nested-loop `has_duplicates` with a `seen = set()` version.
- Memoisation and DP, from [21 Algorithm_Efficency_Examples_original.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/21 Algorithm_Efficency_Examples_original.ipynb>) ("solve each sub-problem only once, and reuse the stored answer") and the knapsack recursion and DP in [33 Greedy_Algorithm.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/33 Greedy_Algorithm.ipynb>). That notebook says: make one "Yes/No" decision per item and let the function call itself. This is exactly the shape of `best_from`.
- Queues, from [24 Queue.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/24 Queue.ipynb>) (FIFO with enqueue/dequeue) and the deque table in [29 Trees.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/29 Trees.ipynb>) ("append(x) … O(1)", "popleft() … O(1)").
- Trees, from [29 Trees.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/29 Trees.ipynb>): a `TreeNode` class, and recursive pre-order "(DFS)" traversal.
- Patterns, from [38 Patterns_4 (1).ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/38 Patterns_4 (1).ipynb>): "are we adding the same days again and again? … Avoid repeated work", and a pattern map that lists Hashing, Prefix sums, Two pointers, Sliding window and Binary search.
- Timing charts, from [36 HandlingData.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/36 HandlingData.ipynb>): times brute force, sort and set for sizes 500 to 10,000 and plots them ("A chart shows in a second what a table hides").

### Inferences
Ranked upgrade list. Every item uses plain loops, ifs, functions and small classes, keeps the INSTRUCTIONS.md names untouched, and does not edit the checks.

| # | Upgrade | Course topic | File / owner | New names (existing names unchanged) | Demo value | Effort |
|---|---|---|---|---|---|---|
| 0 | Correctness first: give the count plan a stated tie-break rule (max count, then fewest 3-way rings), or report the best-to-worst band | Greedy criteria and ties; 30 Sorting (stable ties) | `sweep.py` / Simulation (`run_sweep` builds the count plan), with the Lead | none, or `count_plan_with_tie_rule(rings, solver)` | Protects the headline: today's −2.48% at p = 0.8 could be +4.28% or −3.45% depending on ties (section 1) | S |
| 1 | Binary search for p*, plus a one-slide monotonicity proof | 27 Search (first True in a sorted boolean array) | `sweep.py` / Simulation | `gain_at(pools, p, solver)`, `find_crossover_by_binary_search(pools, solver, threshold=5.0, tolerance=0.001)` | High: "p* = 0.8226 to 3 decimals in 9 probes, not 51 grid points". Same answer as today, now with a proof. | S (about 35 lines, 1 h) |
| 2 | p* uncertainty band (10 seed batches) | 36 HandlingData; reproducibility | `main.py` / Lead (or new `kidney_swap/robustness.py` / Lead) | `p_star_for_seed_batch(first_seed, how_many, n_families)` | High: "p* ≈ 0.82; across 10 independent batches 0.79 to 0.84" | S once #1 exists; about 7 min run with 8 workers |
| 3 | Big-O meets reality timing chart | 20/21 Efficiency, 36 HandlingData | new `kidney_swap/timing.py` / Lead (or Heuristics) | `time_solver(solver, rings, p)`, `timing_table(sizes, seeds)`, `save_timing_chart(rows, path)` | High: one chart explains why the ILP was chosen (rubric item 4) | M (about 80 lines; each exact solve needs a time cap, see pseudocode) |
| 4 | `exact.py` quick wins: set for `used`, sort rings first, clear error past 900 rings | 28 Hashing, 30 Sorting, 14 Recursion | `exact.py` / Heuristics | none (inside `solve` / `best_from`) | Medium: before/after table (2.1 s → 0.46 s on n = 25 seed 0) | S (about 10 changed lines) |
| 5 | Brute-force third referee + plan property checker | 27 Search ("brute force means trying every possibility"), 33 knapsack brute force | `compare_solvers.py` / Lead (or new `kidney_swap/verify.py` / Lead) | `brute_force_best_value(rings, p)`, `plan_problems(plan, pool, rings, p)` | High for the "correctness evidence" slide: 3 independent methods agree | S |
| 6 | Greedy by value per clash | 33 Greedy (value/weight ratio) | `greedy.py` / Heuristics: a NEW class beside `GreedySolver` (its check requires the exact current rule) | `RatioGreedySolver.solve(rings, p)` | High: mean gap 15.8% → 2.3% (n = 100, p = 0.8) | S |
| 7 | Search-tree recorder for the 6-family demo | 29 Trees (TreeNode, DFS pre-order print) | new `kidney_swap/search_tree.py` / Heuristics | `SearchTreeNode`, `RecordingExactSolver.solve(rings, p)`, `print_tree(node, depth)` | High visual: "27 calls instead of 255; here is where the bound cut" | M |
| 8 | `run_sweep`: solve the 2-way plan once per pool | 38 Patterns ("avoid repeated work") | `sweep.py` / Simulation | none (inside `run_sweep`) | Medium: 260 → 160 ILP solves, 30.6 s → 22.2 s, identical rows | S (3 lines moved) |
| 9 | Monthly simulation with a waiting queue | 24 Queue / deque | new `kidney_swap/rounds.py` / Simulation | `WaitingList` (or `deque`), `simulate_months(months, arrivals_per_month, match_every, max_len, p, seed)` | Medium to high: answers "how often should India match?". Monthly matching cuts the mean wait by 1.2 to 1.8 months; 3-way rings add about 5% when matching monthly at p = 0.8 to 0.9. Also shows O patients piling up (about 155 of 190 left waiting). | M to L (about 80 lines) |
| 10 | DFS ring finder up to length L (test 4-way rings) | 29 Trees DFS, 14 Recursion | `rings.py` / Matching: a NEW function beside `find_rings` | `find_rings_up_to(pool, max_len)` | Medium: "4-way rings add at most 1.1% (50 families, p = 1.0) and nothing at p ≤ 0.7, while the ring count grows 6 to 21× (30 to 100 families)". This backs the "3 is enough" assumption with data. | S to M |
| 11 | Memoisation of `best_from` | 21 memo Fibonacci, 33 knapsack DP | `exact.py` / Heuristics (optional branch) | `self.memo` dict | Teaching only: 2 to 6× on some pools, slower on others, deeper recursion | S |
| 12 | Family-by-family branching (V5) | Recursion + greedy ordering | `exact.py` / Heuristics | would replace `best_from`'s logic | Up to 35× faster, but a rewrite, so it conflicts with "targeted upgrades only". Mention, don't do. | M |

Pseudocode for the top items, in the team's style:

```python
# 1. sweep.py (Simulation): binary search for p*
def gain_at(pools, p, solver):
    """Average 3-way gain (percent) over the pools at this one p."""
    two_way_total = 0.0
    three_way_total = 0.0
    for pool in pools:
        rings = find_rings(pool, 3)
        two_way_rings = []
        for ring in rings:
            if len(ring) == 2:
                two_way_rings.append(ring)
        two_way_total = two_way_total + plan_value(solver.solve(two_way_rings, p), p)
        three_way_total = three_way_total + plan_value(solver.solve(rings, p), p)
    if two_way_total == 0:
        return 0
    return (three_way_total - two_way_total) / two_way_total * 100

def find_crossover_by_binary_search(pools, solver, threshold=5.0, tolerance=0.001):
    """Like 'find the first True in a sorted list of True/False':
    as p goes up, 'gain >= threshold' goes False, False, ..., True, True.
    low always has gain below threshold, high always has gain at or above it."""
    low = 0.5
    high = 1.0
    if gain_at(pools, high, solver) < threshold:
        return None                      # never worth it, even at p = 1.0
    while high - low > tolerance:
        middle = (low + high) / 2
        if gain_at(pools, middle, solver) >= threshold:
            high = middle                # the boundary is at middle or below
        else:
            low = middle                 # the boundary is above middle
    return high
```

```python
# 4. exact.py (Heuristics): three small changes inside the existing methods
def solve(self, rings, p):
    if len(rings) > 900:
        raise ValueError("Too many rings for ExactSolver (Python allows about 1,000 nested calls). Use IlpSolver.")
    def value_of_ring(ring):
        return ring_value(ring, p)
    # Trying valuable rings first finds good plans early, so the bound cuts more.
    self.rings = sorted(rings, key=value_of_ring, reverse=True)   # sorted() leaves the input list alone
    self.p = p
    best_value, best_plan = self.best_from(0, set())               # a set, not a list
    return best_plan
# in best_from:  used_after_taking = set(used); for family in ring: used_after_taking.add(family)
```

```python
# 5. compare_solvers.py (Lead): brute force, the course's knapsack brute force applied to rings
from itertools import combinations

def brute_force_best_value(rings, p):
    """Try every group of rings (only for tiny pools: 16 rings = 65,536 groups)."""
    best = 0
    for how_many in range(1, len(rings) + 1):
        for group in combinations(rings, how_many):
            used = set()
            no_family_twice = True
            for ring in group:
                for family in ring:
                    if family in used:
                        no_family_twice = False
                    used.add(family)
            if no_family_twice and plan_value(list(group), p) > best:
                best = plan_value(list(group), p)
    return best
```

```python
# 6. greedy.py (Heuristics): a NEW class, GreedySolver stays exactly as it is
class RatioGreedySolver:
    def solve(self, rings, p):
        # How many other rings does each ring block? (like an item's weight in the knapsack)
        rings_with_family = {}
        for ring in rings:
            for family in ring:
                if family not in rings_with_family:
                    rings_with_family[family] = []
                rings_with_family[family].append(ring)
        score = {}
        for ring in rings:
            blocked = set()
            for family in ring:
                for other in rings_with_family[family]:
                    if other != ring:
                        blocked.add(other)
            score[ring] = ring_value(ring, p) / (1 + len(blocked))
        def score_of_ring(ring):
            return score[ring]
        plan = []
        used = set()
        for ring in sorted(rings, key=score_of_ring, reverse=True):
            clashes = False
            for family in ring:
                if family in used:
                    clashes = True
            if not clashes:
                plan.append(ring)
                for family in ring:
                    used.add(family)
        return plan
```

```python
# 3. timing.py (Lead): stop a slow solver without killing the run
# Simplest beginner-safe rule: time sizes in increasing order and stop trying Exact
# at the first size where one solve took more than 10 seconds (no processes needed).
# Catch RecursionError and write "too deep" in the table, which is a finding, not a crash.
```

```python
# 9. rounds.py (Simulation): the waiting list is a queue
from collections import deque
waiting = deque()
for month in range(months):
    for family in arrivals[month]:
        waiting.append(family)                       # join the back of the line
    if (month + 1) % match_every == 0:
        plan = IlpSolver().solve(find_rings(Pool(list(waiting), arrows_between(waiting)), max_len), p)
        transplanted = run_final_tests(plan, p)      # a ring happens only if all its tests pass
        for _ in range(len(waiting)):                # walk the line once, keep the order
            family = waiting.popleft()
            if family.id not in transplanted:
                waiting.append(family)
```

```python
# 10. rings.py (Matching): rings of any length up to max_len, by depth-first search
def find_rings_up_to(pool, max_len):
    gives_to = {}                                    # family id -> ids its donor can give to
    for family in pool.families:
        gives_to[family.id] = []
    for (giver, receiver) in pool.arrows:
        gives_to[giver].append(receiver)
    rings = []
    def walk(start, path):
        last = path[-1]
        for next_family in gives_to[last]:
            if next_family == start and len(path) >= 2:
                rings.append(tuple(path))            # back to the start: a ring
            elif next_family > start and next_family not in path and len(path) < max_len:
                path.append(next_family)
                walk(start, path)
                path.pop()
    for family in pool.families:
        walk(family.id, [family.id])
    return rings
```

### Gaps
- Pseudocode #3 uses a "stop after 10 s" rule rather than a hard per-solve timeout, because a hard timeout needs `multiprocessing`. That would be too advanced for the stated beginner level, so the chart's last Exact point will be the first slow size, not a 60 s cap.
- The monthly simulation (#9) is a sketch. It has no patient drop-out or death, a fixed 10 arrivals a month, only 10 seeds and 36 months, and no priority for long waiters. Its absolute numbers should not be quoted as Indian policy estimates, only as "monthly vs quarterly" and "2-way vs 3-way" comparisons on the same simulated arrivals.
- The 4-way gain at 100 families rests on only 2 pools. The 5-pool run was stopped at about 10 minutes, because each 4-way ILP took about 15 s.
- Binary search (#1) returns the same p* as the current interpolation (0.8226) for seeds 0 to 19, so its value is rigour and course alignment, not a new answer.

## 4. Verification: property checks, cross-checks, optimality certificate, reproducibility

### Takeaway
Three independent methods agree everywhere they were compared: brute force over every subset, the team's Exact, and the ILP. That covers 1,158 cases on 386 tiny pools with 0 disagreements, and no plan broke a rule (0 of 8,250). Two cheaper "certificates" were also tested. The LP relaxation equals the ILP optimum in only 58% of 100-family pools when p < 1, with a mean gap of 0.4% to 1.4%, so it is a good upper bound but not always a proof. The team's own root bound is far looser (52% to 132%). The cleanest optimality evidence for big pools is therefore HiGHS's "Optimal" status (which `ilp.py` should check), plus Exact and brute-force agreement on small pools.

### Cited Findings
- Brute force (every subset, `itertools.combinations`) agrees with the team's ExactSolver and IlpSolver on 1,158 (pool, p) cases, with 0 disagreements. The pools have 6 to 9 families, seeds 0 to 99, at most 16 rings, and p ∈ {1.0, 0.8, 0.6}. — [EXP/bench_quality.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_quality.py>)
- Property checks found 0 failures in 8,250 plans. The checks are: no family in two rings, every ring is in the ring list, every arrow of every ring exists in `pool.arrows`, and the plan value equals the sum of ring values. The plans were the ILP, greedy and greedy + local search plans on all 2,750 (pool, p) rows of the greedy-gap study. — `plan_problems` in [EXP/exp_common.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/exp_common.py>)
- The existing check suite already uses independent references:
  - networkx `simple_cycles(graph, length_bound=max_len)` for rings ([helpers.py:210-221](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/simple_plan/checks/helpers.py>)).
  - `brute_force_best` over 40 small ring sets ([helpers.py:232-240](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/simple_plan/checks/helpers.py>)).
  - `compare_solvers.py` tests only n = 10 at p ∈ {1.0, 0.7} ([compare_solvers.py:15](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/compare_solvers.py>)). Measured, Exact handles 20 families in a few milliseconds (median 2.8 ms), so n = 20 is affordable.
- LP relaxation vs ILP optimum ([EXP/bench_quality.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_quality.py>)):

  | n | p | LP bound = optimum | mean LP gap | max LP gap | team root bound, mean overestimate |
  |---|---|---|---|---|---|
  | 10 | 1.0 | 99.4% | 0.21% | 33.3% | 52.3% |
  | 20 | 1.0 | 100% | 0.00% | 0.00% | 85.1% |
  | 50 | 0.8 | 84.0% | 0.61% | 8.1% | 123.5% |
  | 100 | 1.0 | 100% | 0.00% | 0.00% | 111.4% |
  | 100 | 0.8 | 58.0% | 0.82% | 3.4% | 120.8% |
  | 100 | 0.6 | 58.0% | 1.42% | 5.9% | 126.8% |
- The 2-way-only optimum from the ILP equals networkx's maximum-cardinality matching in all 200 pools of 100 families (seeds 0 to 199). That is a second, independent algorithm (Edmonds' blossom matching, via networkx) for the 2-way line. — [EXP/bench_pstar.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_pstar.py>)
- Solving the ILP straight against highspy (no pulp) gives the same values as `IlpSolver` on 40 solves (n = 100, seeds 0 to 19, p ∈ {1.0, 0.8}): mean 0.233 s vs 0.296 s. — [EXP/test_highspy_local.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/test_highspy_local.py>), [EXP/highspy_ilp.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/highspy_ilp.py>)
- Reproducibility already in place:
  - Every pool comes from `random.Random(seed)` ([pool.py:50](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/pool.py>)), with seeds 0 to 19 in `main.py`.
  - Versions are pinned in `uv.lock` / `pyproject.toml` (`pulp==2.9.0`).
  - `web/export_results.py` stores `made_at` but no git commit, library versions or machine ([export_results.py:104-108](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/export_results.py>)).

### Inferences
- A three-referee slide would read: "brute force (tiny pools) = Exact (≤ 25 families) = ILP (any size), plus networkx matching for the 2-way line: 0 disagreements in 1,158 + 200 comparisons". It is stronger than the current two-referee story, and it is all course-level code.
- Add a `run_metadata` dict to `main.py`'s output (or to `export_results.py`): seeds, n, p values, git commit (`subprocess.run(["git", "rev-parse", "HEAD"])`), Python, pulp and HiGHS versions, date, runtime. Save it as `results/run_metadata.json` next to `sweep.png`. That makes "reproduce our numbers" a one-command claim.
- Put `plan_problems(plan, pool, rings, p)` in `compare_solvers.py` and call it on every plan in `compare()`. It is cheap, and it catches the class of bug (a family in two rings, a missing arrow) that value comparison alone would miss.
- `ilp.py` should check `pulp.LpStatus[problem.status] == "Optimal"` and raise otherwise. That one line is the real optimality certificate HiGHS already gives us.

### Gaps
- HiGHS's internal MIP-gap numbers were not extracted (pulp does not expose them simply). Only the final status and objective were used.
- Seed sensitivity was measured for p* only, not for the 2-way/3-way averages, so the table has no confidence intervals per p.

## 5. Documentation: what a top-grade submission package contains, and decomposition evidence

### Takeaway
The rubric asks for six things:
1. Problem statement.
2. Assumptions.
3. Decomposition (pseudocode or flowchart "done before you started coding").
4. Algorithm choice and justification ("why this over an alternative").
5. A demo with at least 2 normal cases and 1 edge case.
6. AI usage.

The repo already has strong decomposition evidence: plan, instructions with pseudocode skeletons, and checks were committed 51 minutes to 2.4 days before any code. What is missing is an assumptions register, an algorithm-justification page backed by the timing and gap numbers above, a scripted edge-case demo, an `AI_LOG.md`, and a results-reproduction section with run metadata.

### Cited Findings
- The rubric, quoted from [ATP-PresentationRequirements.pdf](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/ATP-PresentationRequirements.pdf>) (untracked in the repo root):
  - "After presenting, the team should submit full code and documentation for evaluation."
  - Evaluation items 1 to 6, including "Decomposition - Show your pseudocode or flowchart, done before you started coding", "Choice of Algorithm & Justification - What did you use, and why this over an alternative?", "Demo - Run your application on at least 2 normal cases and 1 edge case" and "AI Usage - Discuss where and how you used AI (If any)".
  - "The constraints listed are deliberately incomplete… stating your assumptions clearly is part of what you're being evaluated on."
- Decomposition timeline from `git log --all --date=iso`:

  | When (+0530) | Commit | What |
  |---|---|---|
  | 2026-11-22 21:10:16 to 21:10:19 | 5fe2554, 8122441, 4c9ad46, 71ae129 | Setup, SimplePlan.md + docs/original_plan.md, simple_plan/INSTRUCTIONS.md (pseudocode skeletons for every file), all check scripts |
  | 2026-11-22 22:01:47 | 08ff760 | First code: ilp.py, compare_solvers.py, main.py (Lead) |
  | 2026-11-25 05:39 to 17:49 | ac3d198 (11:09 local, UTC+0), b2c770a, 741ce46, ceb54ea, cbe619a … | greedy/exact, rings, pool, sweep, demo by the other four members |
  | 2026-11-27 09:08 | 32021c3 | run_sweep + save_chart |
  | 2026-12-02 | 777bab2 … 28ce3a8 | web app, Pages CI |

  The four planning commits land within 3 seconds of each other, so they were committed in one batch rather than written over time.
- The course's own problem-solving template is "Step 1: Understand → Step 2: Decompose → Step 3: Pseudocode → Step 4: Approach → Step 5: Code → Step 6: Test and analyse (edge cases: empty list, one item…)". — [34 Patterns_1.ipynb](</Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/34 Patterns_1.ipynb>)
- SimplePlan.md lists "Keep one short `AI_LOG.md` if the course rubric needs it" as an open choice. The rubric does need it (item 6), and no `AI_LOG.md` exists. `CLAUDE.md` is committed (5fe2554), which is itself evidence of AI use. — [SimplePlan.md](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/SimplePlan.md>)
- `README.md` points to `uv sync` and the check scripts, but does not give the one command that produces the answer (`uv run python kidney_swap/main.py`), the expected output, or the runtime. — [README.md](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/README.md>)

### Inferences
A top-grade package for this repo, mapped to the rubric:
1. **README.md**:
   - A "Run it" box (`uv sync`, `uv run python kidney_swap/main.py`, about 30 s on the test machine (140 s was recorded earlier in `results.js`), prints the table and the ANSWER, writes `results/sweep.png`).
   - A "Check it" box (`check_all.py`, 51 checks).
   - A "Demo" box (`demo.py`, plus a new `edge_cases.py` demo).
2. **DESIGN.md** in the course's 6-step order.
   - Problem in our own words.
   - An assumptions register table with columns assumption / value / source / what changes if wrong. Rows:
     - ring length ≤ 3;
     - the same p for every test;
     - blood mix (Agrawal 2014, pool.py:8-10);
     - tissue pass 0.89 (original_plan.md);
     - pools of 100 families, 20 seeds;
     - one batch match (no arrivals);
     - no altruists or chains;
     - all patients simulated.
   - Decomposition: copy the 5-step plan and the INSTRUCTIONS skeletons, with the git timeline table above as "done before coding" proof. Tagging commit 71ae129 as `plan-before-code` makes it one click on GitHub.
   - Algorithm choice: Greedy vs Exact vs ILP with the runtime table, the greedy-gap table and the RecursionError fact. "We chose the ILP because…" is then backed by numbers.
3. **RESULTS.md**:
   - The table, p* = 0.8226 with the binary-search proof, and the seed-batch band 0.79 to 0.84.
   - The exact reproduction command, with seeds and versions taken from the `run_metadata.json` described in section 4.
4. **Edge-case demo** (rubric item 5): `n = 0`, a one-family pool, an "all O patients with A donors" pool (no arrows, so the plan is empty), and the 100-family Exact attempt that prints "too many rings, use IlpSolver". These are all measured above and all run in under a second.
5. **AI_LOG.md**: one table with date / who / tool / what we asked / what we kept or changed / how we checked it. Cite the check scripts as the "how we checked it".

### Gaps
- No team-internal record (meeting notes, a whiteboard photo) of the decomposition was found, beyond the git history and INSTRUCTIONS.md.
- The kidney-exchange topic is not one of the six problem statements in the requirements PDF (NimbusDesk, GreenCart, SecurePay, SwiftDrop, MentorMatch, CampusEvents). Whether the instructor approved a custom topic is not recorded in the repo. The closest listed statement is MentorMatch (pairing under a compatibility rule).

## 6. Web app: keep the JS port, run Python with Pyodide, or add a FastAPI backend?

### Takeaway
Keep the JavaScript port as the live engine, and protect it with an automated cross-check. The port reproduces Python exactly on 140 pools (families, arrows, rings, greedy plans and exact values). Add a "proven" flag to the Lab. At the slider's maximum of 24 families, the browser's 500 ms exact search occasionally gives up (17 of 400 runs) and once returned a non-optimal plan.

Pyodide is a credible add-on for a "run our real Python" button. The team's unchanged `pool.py`, `rings.py`, `greedy.py` and `exact.py` ran in Pyodide 314.0.8 and matched CPython on all 140 pools, and even pulp 2.9.0 + highspy worked. The cost is about 13 MB of runtime download and solves that are roughly 40× slower for the ILP.

A FastAPI backend does not fit GitHub Pages (static hosting only) and adds a live-server failure point during the talk.

### Cited Findings
- **JS port cross-check** (Node 24.18 loading the repo's [web/kidney.js](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/kidney.js>) unchanged; 140 pools: n = 6, 10 and 20 with seeds 0 to 39, n = 50 and 100 with seeds 0 to 9; p ∈ {1.0, 0.8, 0.6}):
  - 0 mismatches in families, arrows, rings or greedy plans.
  - 0 mismatches in `exactSolve` values (n ≤ 20).
  - `fastExactSolve` was within its time limit and optimal for n ≤ 20 (median 0 ms, max 47 ms).
  - At n = 50 with a 5 s limit, it was unproven in all 30 cases and non-optimal in 19 of 30.
  
  — [EXP/js_crosscheck.js](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/js_crosscheck.js>), [EXP/js_crosscheck_dump.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/js_crosscheck_dump.py>)
- **The Lab at its own limits**: the slider allows 4 to 24 families ([web/index.html:227](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/index.html>)), and it calls `fastExactSolve(rings, p, 500)` without reading `.proven` ([web/app.js:1169-1181](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/app.js>)). At n = 24 (seeds 0 to 99, p ∈ {1.0, 0.7, 0.5, 0.3}, up to 376 rings) the search was unproven in 17 of 400 runs, gave 1 non-optimal value, and took at most 534 ms. The machine was loaded by other jobs at the time. — [EXP/lab_check.js](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/lab_check.js>), [EXP/lab_ref.py](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/lab_ref.py>)
- **What Pyodide packages**: the Pyodide package list shows highspy 1.13.1, networkx 3.6.1, matplotlib 3.10.8 and scipy 1.18.0, and no pulp. — [Pyodide: Packages built in Pyodide](https://pyodide.org/en/stable/usage/packages-in-pyodide.html)
  - The lock file for v314.0.8 confirms this. It targets Python 3.14.2, and highspy depends on numpy. — [pyodide-lock.json v314.0.8](https://cdn.jsdelivr.net/pyodide/v314.0.8/full/pyodide-lock.json)
  - Download sizes (fetched from that CDN): `pyodide.asm.wasm` 9,597,892 B (3,546,161 B gzipped), `python_stdlib.zip` 2,545,550 B, `pyodide.asm.mjs` 1,250,259 B, the numpy wheel 2,960,568 B, the highspy wheel 860,612 B, and the matplotlib wheel 6,982,033 B. — [Pyodide CDN v314.0.8](https://cdn.jsdelivr.net/pyodide/v314.0.8/full/)
  - An older Pyodide roadmap quotes "a 6.4 MB download" and "4 to 5 seconds" to initialise. That page may be out of date. — [Pyodide roadmap](https://pyodide-ryanking13.readthedocs.io/en/stable/project/roadmap.html)
- **Pyodide test run** (Node, `pyodide@314.0.8` from npm; [EXP/pyodide_test.mjs](</private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/pyodide_test.mjs>)):
  - `loadPyodide` took 1.2 s from local files.
  - The team's `pool.py`, `rings.py`, `greedy.py` and `exact.py`, copied in unchanged, gave identical pools, rings, greedy plans and exact values on all 140 pools.
  - `find_rings` at n = 100 took 48.8 ms, against 3.7 ms median natively.
  - `loadPackage("highspy")` took 0.94 s from the CDN.
  - The highspy ILP matched CPython on 390 solves (n ≤ 50). Its max was 4.2 s at n = 50, and it took 9.5 s at n = 100.
  - `micropip.install("pulp==2.9.0")` took 2.6 s, and `pulp.HiGHS(msg=False)` then solved a 2-variable binary model correctly.
  - Caveat: these timings were taken while other benchmarks were running.
- **pulp wheel sizes**: PuLP 2.9.0 is a 17,678,417 B pure-Python wheel. It is mostly bundled CBC binaries: `pulp/solverdir` is 39 MB on disk in this venv. The latest pulp (4.3.1) ships only platform-specific wheels (cp312 to cp315 for macOS, Linux and Windows). — [PyPI JSON for PuLP](https://pypi.org/pypi/PuLP/json)
- **highs-js**: "compiled to WebAssembly"; "solves linear, mixed-integer, and convex quadratic models"; "`highs.solve()` … accepts CPLEX LP text"; "This WebAssembly build is single-threaded". MIT licence. — [highs-js on GitHub](https://github.com/lovasoa/highs-js)
  - The npm `highs` package is at 1.16.0 (the same HiGHS version as the team's local solver, 1.16.0), with an unpacked size of 4,471,143 B. `highs.wasm` is 3,985,864 B (1,357,355 B gzipped). — [npm registry: highs](https://registry.npmjs.org/highs/latest); [jsDelivr highs@1.16.0](https://cdn.jsdelivr.net/npm/highs@1.16.0/build/highs.wasm)
- **Hosting**: "GitHub Pages is a static site hosting service that takes HTML, CSS, and JavaScript files straight from a repository". — [GitHub Docs](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages). The team deploys `web/` to Pages on every push to main ([.github/workflows/pages.yml](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/.github/workflows/pages.yml>)).

### Inferences
- **Recommendation: keep the JS port and add three small things.**
  1. A `check_web_port` step: the Node script above, run in CI, comparing `kidney.js` with Python on fixed seeds. This turns "if you change a rule, change it in kidney.js too" ([web/README.md:47](</Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/README.md>)) from a promise into a test.
  2. Show "best found (not proven)" when `fastExactSolve(...).proven` is false.
  3. Either keep the slider at 24 or lower it to 20, where every measured case was proven within 47 ms.
  
  It is the lowest-risk option for a live talk: it works offline once loaded and responds instantly.
- **Optional, high-wow: a Pyodide "Run the real Python" button** on the Proof view. It loads the team's actual `.py` files and shows that the browser's results equal Python's. That directly answers "is the JS the same as your Python?". Use highspy directly (0.86 MB plus numpy 2.96 MB) rather than pulp (17.7 MB, mostly unused CBC binaries). Expect about 13 MB of core download, and many seconds per 100-family ILP. Keep it off the critical path of the talk.
- **highs-js** is the better choice if the Lab must solve 30 or more families exactly in the browser. It is a true ILP at 1.36 MB gzipped. But it means writing LP text in JS, which no team member owns, and it is not Python, so it does not help the "explain your own code" requirement.
- **FastAPI: not recommended.** It needs a separate always-on host, because Pages is static. It also adds a network dependency during the presentation, and it demonstrates nothing new about the algorithms.

### Gaps
- Pyodide was tested under Node, not in a real browser tab, so browser download and parse times on a slow network were not measured.
- The team's unchanged `ilp.py` (through pulp) was not run end to end in Pyodide. Only a toy pulp + HiGHS model was, plus a direct-highspy ILP.
- highs-js was not run. Its claims come from its README and the npm metadata.
