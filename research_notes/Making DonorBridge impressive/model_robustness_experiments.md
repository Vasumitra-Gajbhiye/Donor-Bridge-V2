# DonorBridge model robustness: how solid is p*, what does it depend on, and what does it hide?

All numbers below were measured by running experiments on the repo's own `make_pool` and `find_rings` (imported unchanged from `kidney_swap/`). No repo file was modified. Scripts live in the scratch folder `/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/`. It is session scratch space and may be wiped, so the method is described below in enough detail to rebuild it. Scripts:

- [reproduce.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/reproduce.py): runs the repo's own `run_sweep(pools, [1.0 … 0.5], IlpSolver())` on 100 families × seeds 0–19.
- [engine.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/engine.py): the exact parametric engine (see (a) Method).
- [run_pools.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/run_pools.py): one JSON line per pool.
- [analyze.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/analyze.py): every table.
- [national_vs_local.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/national_vs_local.py): per-100-families table.
- [backarc_check.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/backarc_check.py): embedded-swap count.
- [check_p0999.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/check_p0999.py): tie-break trick and threshold-interpolation check.
- [pool_variant.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/pool_variant.py), [run_arrow.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/run_arrow.py) and [tissue_tables.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/tissue_tables.py): tissue-chance sensitivity.
- Raw per-pool data and analysis output are in `out/`.

## (a) Uncertainty of the headline p* ≈ 0.82, and is the gain monotone in p?

### Takeaway
The headline reproduces exactly: p* = 0.8226 on the saved 20 pools. Those 20 pools alone only pin p* to a bootstrap 95% CI of [0.793, 0.868]. With 500 pools, p* = 0.822 [0.816, 0.829]. The gain from 3-way rings (by expected value) is not just monotone in p. It is zero below p = 2/3 (exactly zero in 499 of 500 pools; the pooled gain is at most 0.02%) and linear above it: **gain(p) = G1 × (3p − 2)**, where G1 is the gain at p = 1. So **p* = 2/3 + 5% / (3 × G1)**, and the whole curve is fixed by one number, the 3-way gain at p = 1.

### Cited Findings

#### Method (how the numbers were made)
- **Reproduction with the repo's own code.** `reproduce.py` printed exactly the saved table in `web/data/results.js`. That table is: 2-way 43.50 / 35.23 / 27.84 / 21.32 / 15.66 / 10.88; by-count 48.15 / 36.68 / 27.15 / 19.38 / 13.21 / 8.46; by-expected 48.15 / 37.87 / 29.03 / 21.54 / 15.66 / 10.88; crossover 0.82258. It ran in 29.9 s on this machine; the saved run says 140 s. — [reproduce.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/reproduce.py)
- **Why an exact engine was possible.** A plan's expected value depends only on two counts: N2 (2-way swaps) and N3 (3-way rings). The value is 2p²·N2 + 3p³·N3 = 2p²·(N2 + 1.5p·N3). So the best plan at p is the plan that maximises N2 + λ·N3, with λ = 1.5p. For each pool the engine finds every (N2, N3) point that is optimal for some λ in [0.6, 1.5] (p in [0.4, 1.0]). It does this by solving at λ = 0.6 and λ = 1.5, then at the λ where two known points tie, and so on, using exact fractions to test ties. That gives the exact expected-value curve for every p at once, with no grid. It took 4.6 HiGHS solves per pool on average at n = 100. HiGHS was called through `highspy` with `mip_rel_gap = 0`. — [engine.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/engine.py)
- **Cross-check.** On seeds 0–19 the engine gives the same table to every printed digit as the repo's `run_sweep` and `IlpSolver`. So the repo ILP's default MIP gap did not cause any suboptimal plans there. — [analysis_a.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_a.md)
- **Runs.** n = 100 families, seeds 0–499 (500 pools), run as 5 parallel processes of 100 seeds each. Each process took 367–391 s while the machine was heavily loaded by other jobs (load average 40–80). That is 3.8 s per pool for everything: hull, count ties, plans, ceilings, and the repo IlpSolver at p = 1, which averaged 0.31 s. — [run_pools.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/run_pools.py)
- **Pool shape (500 pools, n = 100).** 24.7% of the 9,900 possible arrows exist. On average there are 400.8 2-way swaps and 5,025 3-way rings per pool. — [analyze run](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_a.md)

#### Table A1: n = 100, all 500 pools (seeds 0–499)
Mean expected transplants per pool with a 95% CI (mean ± 1.96 SE). Gains are ratio-of-means, as in `sweep.py`, with bootstrap 95% CIs (2,000 resamples of pools). The by-count columns are explained in (d). — [analyze.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/analyze.py)

| p | 2-way | 3-way by count (repo HiGHS tie-break) | 3-way by count (ties → more 2-way) | 3-way by count (ties → more 3-way) | 3-way by expected | gain by expected | gain by count (repo) |
|---|---|---|---|---|---|---|---|
| 1.00 | 42.30 [41.72, 42.88] | 46.83 [46.22, 47.43] | 46.83 | 46.83 | 46.83 [46.22, 47.43] | 10.70% [10.27, 11.14] | 10.70% [10.27, 11.14] |
| 0.95 | 38.18 [37.66, 38.70] | 41.13 [40.60, 41.65] | 41.65 | 41.06 | 41.65 [41.11, 42.19] | 9.10% [8.73, 9.47] | 7.73% [7.32, 8.14] |
| 0.90 | 34.26 [33.80, 34.73] | 35.89 [35.44, 36.35] | 36.83 | 35.78 | 36.83 [36.35, 37.31] | 7.49% [7.19, 7.80] | 4.75% [4.36, 5.15] |
| 0.85 | 30.56 [30.14, 30.98] | 31.11 [30.71, 31.50] | 32.36 | 30.96 | 32.36 [31.94, 32.78] | 5.89% [5.65, 6.13] | 1.78% [1.39, 2.19] |
| 0.80 | 27.07 [26.70, 27.44] | 26.75 [26.41, 27.09] | 28.23 | 26.57 | 28.23 [27.86, 28.60] | 4.29% [4.11, 4.46] | −1.20% [−1.61, −0.76] |
| 0.75 | 23.79 [23.47, 24.12] | 22.80 [22.51, 23.09] | 24.43 | 22.61 | 24.43 [24.11, 24.76] | 2.68% [2.57, 2.79] | −4.17% [−4.63, −3.71] |
| 0.70 | 20.73 [20.44, 21.01] | 19.25 [19.00, 19.49] | 20.95 | 19.04 | 20.95 [20.67, 21.23] | 1.08% [1.03, 1.12] | −7.14% [−7.64, −6.65] |
| 0.667 | 18.82 | 17.11 | 18.82 | 16.90 | 18.82 | 0.02% [0.01, 0.04] | −9.11% |
| 0.65 | 17.87 | 16.06 | 17.78 | 15.86 | 17.87 | 0.01% [0.00, 0.03] | −10.12% |
| 0.60 | 15.23 [15.02, 15.44] | 13.23 [13.06, 13.41] | 14.90 | 13.04 | 15.23 [15.02, 15.44] | 0.01% [0.00, 0.03] | −13.09% [−13.68, −12.50] |
| 0.50 | 10.57 [10.43, 10.72] | 8.56 [8.44, 8.68] | 10.01 | 8.39 | 10.58 [10.43, 10.72] | 0.01% [0.00, 0.02] | −19.04% [−19.73, −18.32] |

The same table for seeds 0–19, which are the saved headline pools, has wider CIs. The 2-way column at p = 1 is 43.50 [40.39, 46.61]. Gain by expected at p = 0.9 is 7.48% [5.82, 9.14] and at p = 0.8 it is 4.28% [3.33, 5.22]. Gain by count (repo) at p = 0.85 is 0.81% [−1.54, 3.24]. — [analysis_a.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_a.md)

#### Table A2: p* (where gain by expected falls to 5%) and its uncertainty
p* is computed exactly on a 0.0005 grid of p using the exact per-pool curves. The CI is a bootstrap over pools (2,000 resamples). — [analyze.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/analyze.py)

| pools (n = 100) | gain at p = 1 (G1) | exact p* | bootstrap 95% CI | closed form 2/3 + 0.05/(3·G1) | repo's 6-point `find_crossover` |
|---|---|---|---|---|---|
| seeds 0–19 (saved headline) | 10.69% | 0.8226 | [0.7932, 0.8681] | 0.8226 | 0.8226 |
| seeds 0–199 | 11.11% | 0.8167 | [0.8080, 0.8259] | 0.8167 | — |
| seeds 0–499 | 10.70% | 0.8223 | [0.8161, 0.8291] | 0.8224 | — |
| 25 disjoint batches of 20 pools | 8.60% to 13.35% | min 0.7915, max 0.8605, mean 0.8238, SD 0.0173 | — | — | equal to exact p* in all 25 batches (max abs diff < 1e-6) |

#### Structure of the curve (why it is linear)
- Across all 500 pools, every change in the best (N2, N3) inside p ∈ [0.4, 1) happens at **λ = 1, that is p = 2/3**. There were 498 such changes and 100% of them were at λ = 1. Per pool, the first p at which any 3-way ring beats the best 2-way plan was 2/3 in 497 pools and p = 1 in 2 pools, where it is only a tie at p = 1. In 1 pool (seed 404) a 3-way ring helps at every p. — [analysis_a.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_a.md)
- In 499 of 500 pools the expected-value plan at p = 0.8 has N3 = T* − 2·M2 and N2 = M2 − N3. Here M2 is the most 2-way swaps possible and T* is the most transplants with 3-way rings. In words, **each useful 3-way ring replaces exactly one 2-way swap and brings in exactly one extra family.** — [engine + analysis](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/engine.py)
- Monotonicity was checked numerically on the 0.0005 grid. Gain by expected never decreases as p rises, for seeds 0–19, 0–199 and 0–499. Gain by count is exactly a straight line in p; the saved numbers step by 6.59 points per 0.1 of p. — [analysis_a.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_a.md)

### Inferences
- **Why it must be monotone.** Gain(p) = mean over pools of max(N2 + 1.5p·N3), divided by mean M2, minus 1. The 2p² factor cancels. Each term is the maximum of straight lines that do not slope down, so the gain is convex and never decreases in p. This holds for any pool generator.
- **Why it is linear with a kink at 2/3.** A 3-way ring that replaces a swap and adds one family is worth 3p³ against the 2p² it replaces. That trade pays exactly when p > 2/3. Since this is the only trade that ever occurs, gain(p) = (k / M2)·(1.5p − 1) = G1·(3p − 2), where k is the number of such rings.
- **The 5% rule matters more than the sampling noise.** With G1 = 10.7%, p* = 2/3 + t/(3·G1) gives p* = 0.760 for a 3% threshold, 0.822 for 5%, and 0.978 for 10%. For comparison, the 500-pool CI is only ±0.007, and a typical 20-pool run moves p* by about ±0.035 (2 SD of the batch values).
- The headline "p* ≈ 0.82" is statistically fine with 500 pools. With 20 pools, a slide should say "between about 0.79 and 0.87".

### Gaps
- The CI covers only Monte-Carlo noise in the simulated pools. It does not cover model error: the homogeneous tissue chance, independent blood groups, the same p for every test, and no fallback when a 3-way ring fails. See (e).
- The exact engine is research code that calls `highspy` directly. It is not beginner-readable and should not go into the repo as-is.

## (b) Pool size: one hospital's pool vs a national pool

### Takeaway
The bigger the pool, the **less** 3-way rings add in relative terms. The gain at p = 1 falls from 16.5% (n = 10–20) to 10.7% (n = 100), 7.9% (n = 200, 120 pools) and about 6.3% (n = 400, only 5 pools). p* therefore rises from 0.76 to 0.82, 0.88 and about 0.93. Pooling itself is worth more than 3-way rings: a national pool with 2-way swaps only (45.6 transplants per 100 families at p = 1, n = 200) beats hospital-sized pools that allow 3-way rings (33.0 at n = 10, 40.2 at n = 20, 44.2 at n = 50). It still beats them at p = 0.8 (29.2 against 19.4, 23.6 and 26.2). Whether "3-way is worth it at a given p" therefore depends on whether India pools nationally.

### Cited Findings
- NOTTO's e-Pratyaropan portal and app launched on 3 August 2026. ThePrint (13 Aug 2026) says it "will also enable national matching of swap donors". It quotes NOTTO's director that swap donors are "often matched within individual hospitals" today. The article uses the future tense and gives no swap numbers. — [ThePrint, 13 Aug 2026](https://theprint.in/health/800-medical-colleges-capable-of-retrieving-organs-but-just-200-do-how-notto-aims-to-revamp-transplants/3013925/)
- Roth, Sönmez & Ünver also simulated pools of 25, 50 and 100 pairs, using a US blood mix and PRA-based crossmatches. Mean matched pairs were: 2-way 8.86 vs 2- and 3-way 11.272 at n = 25; 21.792 vs 27.266 at n = 50; 49.708 vs 59.714 at n = 100. That is a 3-way gain of +27%, +25% and +20%, which also shrinks as the pool grows. They note that "larger populations … increase the percentage of patients of all kinds who can find exchanges". — [RSU, NBER w11402, Table 2](https://www.nber.org/papers/w11402)

#### Table B1: pool size (all seeds start at 0; exact engine; p* bootstrap CI over pools)
— [analyze.py (b)](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/analyze.py)

| n families | pools | 2-way transplants at p = 1 (share of n) | 3-way at p = 1 (share) | any-length-ring ceiling (share) | blood-group-only ceiling (share) | gain at p = 1 [95% CI] | exact p* [95% CI] | pools where 3-way adds nothing at p = 1 | engine s/pool |
|---|---|---|---|---|---|---|---|---|---|
| 10 | 1000 | 2.83 (28.3%) | 3.30 (33.0%) | 3.40 (34.0%) | 3.77 (37.7%) | 16.5% [15.2, 17.8] | 0.761 [0.750, 0.772] | 603 (60%) | 0.01 |
| 20 | 1000 | 6.90 (34.5%) | 8.04 (40.2%) | 8.21 (41.0%) | 8.43 (42.1%) | 16.5% [15.7, 17.4] | 0.765 [0.759, 0.771] | 265 (26%) | 0.06 |
| 50 | 500 | 19.40 (38.8%) | 22.11 (44.2%) | 22.35 (44.7%) | 22.41 (44.8%) | 13.9% [13.3, 14.6] | 0.787 [0.781, 0.793] | 19 (4%) | 0.36 |
| 100 | 500 | 42.30 (42.3%) | 46.83 (46.8%) | 47.21 (47.2%) | 47.25 (47.2%) | 10.7% [10.3, 11.1] | 0.822 [0.816, 0.829] | 2 (0%) | 3.8 |
| 200 | 120 (seeds 0–119) | 91.20 (45.6%) | 98.43 (49.2%) | 98.97 (49.5%) | 98.97 (49.5%) | 7.9% [7.3, 8.6] | 0.877 [0.861, 0.894] | 1 (1%) | 64.8 (min 10, max 392) |
| 400 | 5 (seeds 0–4) | 190.40 (47.6%) | 202.40 (50.6%) | 203.20 (50.8%) | 203.20 (50.8%) | 6.3% [4.7, 8.2] | 0.931 [0.869, 0.992] | 0 | 612 (480–725) |

**Runs and runtimes.** Seeds were 0–999 for n = 10 and 20, 0–499 for n = 50 and 100, 0–119 for n = 200, and 0–4 for n = 400.
- n = 10, 20 and 50 ran in a single process: 10.6 s, 56.2 s, and about 3 min.
- n = 200 ran as 6 processes of 20 seeds, taking 1,089–1,465 s each. That is over the 10-minute target, because other jobs had the machine at load average 40–90.
- n = 400 ran in "lite" mode (hull and ceilings only, no count-tie solves or repo-ILP pick), one pool per process, with 346,564 3-way rings per pool. Each pool took 480–725 s. More n = 400 pools were skipped because each one takes about 10 minutes.
- On each n = 400 pool: gain at p = 1 was 7.4%, 5.6%, 4.1%, 9.7% and 5.0%. All five reached the any-length and blood-group ceilings exactly or within 0–4 families, and every breakpoint was at λ = 1.

— [run_pools.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/run_pools.py), [analysis_b.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_b.md)

The ceilings are upper bounds. The any-length ceiling is the most families that can sit in rings of any length given this pool's arrows (an assignment LP). The blood-group-only ceiling is the most families that could be matched if tissue never failed (a flow LP over the 16 patient–donor blood types).

#### Table B2: expected transplants per 100 families, small vs large pools
— [national_vs_local.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/national_vs_local.py)

| n families | pools | 2-way p = 1 | 3-way (expected) p = 1 | 2-way p = 0.9 | 3-way p = 0.9 | 2-way p = 0.8 | 3-way p = 0.8 | 2-way p = 0.7 | 3-way p = 0.7 |
|---|---|---|---|---|---|---|---|---|---|
| 10 | 1000 | 28.3 | 33.0 | 23.0 | 25.6 | 18.1 | 19.4 | 13.9 | 14.2 |
| 20 | 1000 | 34.5 | 40.2 | 27.9 | 31.2 | 22.1 | 23.6 | 16.9 | 17.2 |
| 50 | 500 | 38.8 | 44.2 | 31.4 | 34.5 | 24.8 | 26.2 | 19.0 | 19.3 |
| 100 | 500 | 42.3 | 46.8 | 34.3 | 36.8 | 27.1 | 28.2 | 20.7 | 21.0 |
| 200 | 120 | 45.6 | 49.2 | 36.9 | 39.0 | 29.2 | 30.1 | 22.3 | 22.5 |
| 400 | 5 | 47.6 | 50.6 | 38.6 | 40.3 | 30.5 | 31.2 | 23.3 | 23.5 |

#### Table B3: each pool on its own ("one hospital"); per-pool gain and per-pool p*
— [analyze.py (b)](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/analyze.py)

| n | pools | pools with 0 two-way swaps (gain undefined) | per-pool gain at p = 1, mean / median | pools whose own gain never reaches 5% | per-pool p*: 10th / 25th / 50th / 75th / 90th percentile (pools that reach 5%) |
|---|---|---|---|---|---|
| 10 | 1000 | 181 | 17.6% / 0.0% | 427 (43%) | 0.700 / 0.700 / 0.717 / 0.733 / 0.767 |
| 20 | 1000 | 14 | 18.5% / 16.7% | 251 (25%) | 0.700 / 0.717 / 0.750 / 0.800 / 0.833 |
| 50 | 500 | 0 | 14.7% / 13.6% | 51 (10%) | 0.728 / 0.750 / 0.783 / 0.833 / 0.900 |
| 100 | 500 | 0 | 11.0% / 10.4% | 63 (13%) | 0.761 / 0.778 / 0.817 / 0.858 / 0.911 |
| 200 | 120 | 0 | 8.1% / 8.0% | 28 (23%) | 0.792 / 0.814 / 0.856 / 0.901 / 0.939 |
| 400 | 5 | 0 | 6.3% / 5.6% | 2 (40%) | 0.849 / 0.865 / 0.890 / 0.929 / 0.951 |

At n = 100, the per-pool gain at p = 1 ranges from 0% to 30%; its 10th, 50th and 90th percentiles are 4.5%, 10.4% and 17.5%. — [analysis run](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_b.md)

#### Structure holds at every size
At n = 10, 20, 50 and 200, almost every change in the best plan is again at λ = 1 (p = 2/3). The counts were: n = 10, 390 of 390; n = 20, 734 of 735; n = 50, 481 of 483; n = 200, all. The rare exceptions are at λ = 4/3 (p = 0.889). A 3-way ring helps at every p in only 7 of 1000 pools at n = 10 and 6 of 1000 at n = 20. So p* ≈ 2/3 + 0.05/(3·G1) at every size. — [analysis output](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/)

### Inferences
- **The answer depends on national pooling.** In a national pool, 3-way rings still add transplants at every p above 2/3. The relative gain is smaller (7.9% at n = 200), so the 5% rule is cleared only above p ≈ 0.88 [0.86, 0.89]. At n = 400 it may be about 0.93, but that rests on just 5 pools. In hospital-sized pools the average gain is larger (16.5%), but it is lumpy. At n = 10, 60% of pools gain nothing from 3-way rings, and a few gain a lot.
- **Policy order for the deck.** In this model the biggest lever is to pool nationally. At n = 10, 3-way rings add +4.7 transplants per 100 families (28.3 to 33.0). Pooling with 2-way swaps only adds +17.3 (28.3 to 45.6 at n = 200). Adding 3-way rings to a national pool of 200 adds +3.6 more (45.6 to 49.2). Allowing 3-way rings is second-order once the pool is large. This matches RSU's finding that the 3-way gain shrinks as pools grow.
- **Why the gain shrinks.** In a large dense pool, maximum 2-way matching already gets within about 3 families per 100 of the blood-group ceiling. The ceiling caps what any ring length can add (see (c)).

### Gaps
- n = 400 has only 5 pools, so its CI is wide: p* 0.931 [0.869, 0.992]. More pools were skipped because each takes 8–12 minutes with about 347,000 3-way rings. The count-tie and repo-ILP solves were also skipped at n = 400, so it has no by-count row.
- The n = 200 runs exceeded the 10-minute target per process (18–24 min for 20 pools) because the shared machine was heavily loaded.
- Real pools are sparser than this model's because of highly sensitised patients (see (e)). At n = 100, making arrows sparser raised the 3-way gain (10.7% → 19.1% at an arrow chance of 0.5; (e) tissue table). So the pool-size trend was only measured for the dense default; how it interacts with sparsity was not run. No Indian pool-size data was found.

## (c) Who is left out?

### Takeaway
The hypothesis holds, with one refinement. The families left out are overwhelmingly under-demanded O-patient / non-O-donor pairs: 76% of the unmatched under 2-way, 82% under 3-way. They almost never form a ring among themselves: in 499 of 500 pools no 3-way ring lies wholly inside the 2-way-unmatched set. The exact reason the expected-value plan equals the 2-way plan at p ≤ 0.6 is that the only useful 3-way trade is "swap 1 two-way for 1 three-way ring that brings in one extra family", which pays only above p = 2/3. "No algorithm can create O donors" is quantitative. A pool of 100 holds 51.4 O patients but only 8.0 O donors, so at least 43.4 O patients (84%) stay unmatched under any algorithm and any ring length. The 3-way plan already matches 7.99 O patients, which is essentially every O donor.

### Cited Findings

#### Table C1: n = 100, 500 pools; mean families per pool by pair type (patient-donor), and how many are left unmatched under each plan
— [analysis_c.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_c.md)

| pair type | RSU class | in pool | unmatched 2-way | unmatched 3-way p = 1 | unmatched 3-way p = 0.8 | unmatched 3-way p = 0.7 |
|---|---|---|---|---|---|---|
| O-B | under-demanded | 24.61 | 22.12 | 21.93 | 21.93 | 21.87 |
| O-A | under-demanded | 17.70 | 15.88 | 15.40 | 15.41 | 15.46 |
| O-AB | under-demanded | 6.06 | 5.81 | 6.05 | 6.05 | 6.05 |
| B-AB | under-demanded | 5.15 | 4.55 | 4.28 | 4.28 | 4.24 |
| A-AB | under-demanded | 3.75 | 3.31 | 3.10 | 3.12 | 3.16 |
| A-B | reciprocal | 14.96 | 2.07 | 1.03 | 1.01 | 1.03 |
| B-A | reciprocal | 15.02 | 2.20 | 1.32 | 1.31 | 1.31 |
| O-O | self | 3.01 | 0.57 | 0.02 | 0.02 | 0.01 |
| B-B | self | 2.38 | 0.55 | 0.00 | 0.00 | 0.00 |
| A-A | self | 1.25 | 0.51 | 0.00 | 0.00 | 0.00 |
| AB-AB | self | 0.15 | 0.11 | 0.04 | 0.05 | 0.04 |
| B-O, A-O, AB-O, AB-B, AB-A | over-demanded | 5.96 | 0.01 | 0.00 | 0.00 | 0.00 |
| **total** | | 100 | **57.70** | **53.17** | **53.17** | **53.17** |

By class, unmatched 2-way → 3-way (p = 1): under-demanded 51.68 → 50.76; reciprocal (A-B/B-A) 4.27 → 2.35; self-demanded 1.75 → 0.06; over-demanded 0.01 → 0. The O-patient / non-O-donor share of the unmatched is 75.9% under 2-way and 81.6% under 3-way at p = 1, 0.8 and 0.7. The unmatched composition is the same at p = 1, 0.8 and 0.7 because the same families get in; only the ring shape changes. At n = 20 the share is 66.8% → 71.9%, and at n = 50 it is 72.2% → 78.3%. — [analysis_c.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_c.md)

#### Hypothesis test (n = 100, 500 pools)
- **Inside the leftover set.** No 3-way ring lies wholly inside the families left out by the 2-way plan in 499/500 pools. In only 1/500 pools can any maximum 2-way plan take an extra 3-way ring without breaking a swap; that is the "never break a swap" count, `k_twofirst > 0`. The same counts were 982/986 and 6/986 at n = 20, and 500/500 and 0/500 at n = 50. — [analysis_c.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_c.md)
- **Rings touching the leftover set.** There are many 3-way rings with two left-out families and one matched family: 389 per pool on average. They are never used below p = 2/3, because every breakpoint is at λ = 1 (see (a)). Using them still trades one swap for one ring and gains one net family. — [analysis_a.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_a.md)
- **O donors.** Per pool of 100 there are 51.39 O patients and 8.03 O donors. O patients matched: 7.00 under 2-way and 7.99 under 3-way at p = 1. The lower bound on unmatched O patients, max(0, O patients − O donors), is 43.36 per pool. — [analysis_c.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_c.md)
- **Ceilings.** The 3-way plan at p = 1 reaches the blood-group-only ceiling (unlimited ring length, perfect tissue) in 336/500 pools and the any-length-ring ceiling in 355/500. On average it is 0.42 families short of the blood ceiling, while 2-way is 4.95 short. 2-way reaches the blood ceiling in only 2/500 pools. — [analysis_c.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_c.md)
- **Embedded swaps.** 90.6% of the 3-way rings in the p = 0.8 expected-value plans contain a back-arc, meaning an embedded 2-way swap (434 of 479 rings, seeds 0–99, 34.5 s). — [backarc_check.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/backarc_check.py)
- **Literature, under-demanded pairs.** RSU call types O-A, O-B, O-AB, A-AB and B-AB the "long side" of the market: they need a kidney in higher demand than the one they offer. With 3-way exchanges, "each type AB-O pair can trade with not one but two pairs on the long side … That increases the size of the maximal-size matching by one for each type AB-O pair". Each 3-way ring therefore adds one extra under-demanded pair, the same "+1 family per ring" pattern measured here. — [RSU, NBER w11402](https://www.nber.org/papers/w11402)
- **Literature, O donors.** RSU conclude that the pairs that cannot benefit are "primarily O blood type patients with A or B donors. To benefit these patients it would be necessary to increase the supply of O type donors". They also note that "the efficient utilization of O donors often requires three-way exchanges". — [RSU, NBER w11402](https://www.nber.org/papers/w11402)

### Inferences
- **What 3-way rings actually do.** They take the reciprocal A-B/B-A surplus and the self-demanded pairs that 2-way leaves over, and "insert" them into existing swaps. They barely touch O patients (+1 O patient per pool) because the O donors are already used up.
- **Fairness slide.** The fairness question, "who is left out?", has the same answer under every policy: O patients with non-O donors. Neither 3-way rings nor a better algorithm changes that. Only more O donors would: altruistic donors or chains, or letting compatible pairs join, which RSU suggest. Longer rings could add at most 0.42 families per 100 at n = 100 (the gap to the blood ceiling).
- **About the p ≤ 0.6 rows.** That the 2-way and expected-value plans are equal at p ≤ 0.6 is not a coincidence of the grid. It holds for all p ≤ 2/3 (499/500 pools), so the rows at 0.6 and 0.5 add no information about the expected-value policy.

### Gaps
- Unmatched sets are not unique: several optimal plans can leave out different families. The table uses the solver's pick, but the totals and the O-donor bound do not depend on that choice.
- Real Indian swap registries' pair-type mix was not checked against this model's mix, which comes from Agrawal et al. donor blood groups with patient and donor drawn independently.

## (d) Tie-breaking in the "picked by count" baseline

### Takeaway
The claim "picked by count loses transplants below p ≈ 0.84" is an artefact of HiGHS's arbitrary tie-breaking. Count-optimal plans tie in 446 of 500 pools. HiGHS picks the plan with the most 3-way rings in 81% of the tied pools. If ties are broken towards 2-way swaps, the count plan is identical to the expected-value plan for every p > 2/3 (500/500 pools) and loses only below p = 2/3. With ties broken towards 3-way rings, it loses below p = 0.829 at n = 100 and 0.876 at n = 200. So "by count" is a band from p = 0.667 to about 0.85, not one curve.

### Cited Findings

#### Table D1: by-count variants
Mean (N2, N3) of the chosen count plan, gain vs 2-way at each p, and the p below which the count plan does worse than 2-way. The by-count gain is exactly linear in p, so that point is (M2 − N2) / (1.5·N3); its CI is a bootstrap over pools. — [analysis_d.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_d.md)

| pools (n = 100) | by-count policy | mean N2 | mean N3 | transplants at p = 1 | gain at 1 | 0.9 | 0.8 | 0.7 | 0.6 | by-count = 2-way at p [95% CI] |
|---|---|---|---|---|---|---|---|---|---|---|
| seeds 0–19 | repo `IlpSolver.solve(rings, 1.0)` (HiGHS tie) | 9.75 | 9.55 | 48.15 | +10.7% | +4.1% | −2.5% | −9.1% | −15.7% | 0.838 [0.799, 0.873] |
| seeds 0–19 | max transplants, then most 2-way swaps | 17.10 | 4.65 | 48.15 | +10.7% | +7.5% | +4.3% | +1.1% | −2.1% | 0.667 |
| seeds 0–19 | max transplants, then most 3-way rings | 8.70 | 10.25 | 48.15 | +10.7% | +3.6% | −3.4% | −10.5% | −17.6% | 0.849 [0.814, 0.880] |
| seeds 0–19 | max 2-way swaps first, then add 3-ways | 21.75 | 0.00 | 43.50 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | — |
| 500 pools | repo (HiGHS tie) | 10.83 | 8.39 | 46.83 | +10.7% | +4.8% | −1.2% | −7.1% | −13.1% | 0.820 [0.813, 0.827] |
| 500 pools | most 2-way swaps | 16.63 | 4.52 | 46.83 | +10.7% | +7.5% | +4.3% | +1.1% | −2.1% | 0.666 [0.666, 0.667] |
| 500 pools | most 3-way rings | 10.14 | 8.85 | 46.83 | +10.7% | +4.4% | −1.8% | −8.1% | −14.4% | 0.829 [0.823, 0.836] |
| 500 pools | max 2-way swaps first, then add 3-ways | 21.15 | ≈0 | 42.31 | 0.0% | 0.0% | 0.0% | 0.0% | 0.0% | — |

- **What HiGHS picks.** Count ties (fewest 3-way rings < most 3-way rings) exist in 446/500 pools. Among those 446, the repo IlpSolver at p = 1 picked the most-3-way plan in 360 (81%), the fewest-3-way plan in 30 (7%), and something in between in 56 (13%). — [analysis_d.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_d.md)
- **Most-2-way equals expected-value.** The "max transplants, then most 2-way swaps" plan has the same (N2, N3) as the expected-value optimum at p = 0.9 in 500/500 pools. — [analysis_d.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_d.md)
- **Other pool sizes.** The by-count crossover depends on pool size and tie-break. HiGHS tie: 0.668 (n = 10), 0.708 (20), 0.768 (50), 0.820 (100), 0.862 [0.851, 0.873] (n = 200, 120 pools). Most 2-way: 0.656, 0.664, 0.668, 0.666, 0.667. Most 3-way: 0.672, 0.711, 0.775, 0.829, 0.876. At n = 200, HiGHS's count plan has 17.48 3-way rings on average, against 7.23 for the most-2-way plan and 19.48 for the most-3-way plan. — [analyze.py (b)](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/analyze.py)
- **UK practice.** The UK national scheme (NHSBT) maximises transplants and then a score. The Glasgow team computed "an optimal ≤ 3-way exchange that contained the minimum number of 3-cycles", which is the "most 2-way" tie-break above. From October 2008 NHSBT changed policy to require that the exchange "contains k 2-cycles, where k is the number of 2-cycles in an optimal pairwise exchange. That is, 3-cycles are permitted so long as they do not lead to a reduction in the maximum possible [2-cycles]", which is the "max 2-way first" row. The reason given was that "none of the four 3-cycles identified in April 2008 led to transplants" (late positive crossmatch, illness, and similar). — [Biró, Manlove & Rizzi, Glasgow TR-2009-298](https://www.dcs.gla.ac.uk/~pat/jchoco/kidneyExchange/papers/ke.pdf)

### Inferences
- **What to say about by-count.** The honest statement is: "a count-based plan that breaks ties towards 2-way swaps (as the UK did) is just as good as the expected-value plan for p > 2/3. A count-based plan that grabs extra 3-way rings it doesn't need loses below p ≈ 0.83." The repo's by-count line shows the second, by accident of the solver.
- **The UK rule gives nothing here.** Under the UK's post-2008 rule (never break a 2-way swap), 3-way rings add **0.0%** in this model (1/500 pools differ). In this model every useful 3-way ring is made by breaking a swap. That is worth a slide: the benefit of 3-way rings only appears if the scheme is willing to rearrange 2-way swaps.
- **The model may understate 3-way rings.** About 90% of the useful 3-way rings contain an embedded swap. Under the UK "effective 2-way" idea, a failed ring could fall back to its embedded swap, which the model's all-or-nothing `k·p^k` ignores. Recourse is outside this note's scope.

### Gaps
- Which plan HiGHS picks among ties depends on solver version and variable order, so the repo's by-count curve may change with a `highspy` upgrade. This was not tested across versions.

## (e) Bugs and questionable logic found in kidney_swap/*.py

### Takeaway
No correctness bugs were found in pool, rings, greedy, exact or ilp. The real issues are about interpretation: the arbitrary count tie-break (d), the coarse grid and small number of pools, the double role of `TISSUE_PASS_CHANCE`, and a homogeneous tissue model that makes the graph so dense that 3-way rings already hit the blood-group ceiling. `TISSUE_PASS_CHANCE` decides both who enters the pool and which arrows exist, so lowering it adds O donors and makes pools easier (42 → 68 transplants per 100 at 0.5). Changing only the arrow chance shows the real effect: p* drops to 0.79 (0.7) and 0.74 (0.5). `find_crossover`'s straight-line interpolation is exact here by luck of the structure. It would be wrong if the bracketing points straddled p = 2/3.

### Cited Findings
- **`sweep.find_crossover` interpolation.** It agreed with the exact p* in 25 of 25 batches (max difference < 1e-6), because gain is exactly linear between 2/3 and 1 (see (a)). If the 5% point ever fell between 0.7 and 0.6, the interpolation would cross the kink at 2/3 and be biased. On the 500 pools, a 1% threshold gives a 6-point interpolation of 0.6927 against the exact 0.6976; at 3% and 5% the two agree (0.7599 and 0.8223) ([check_p0999.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/check_p0999.py)). If the gain at p = 1 is already below the threshold, it returns 1.0, so `main.py` would print "only while p is above about 1.00" rather than "never". This happens at n = 200 for a 10% threshold (G1 = 7.9%). — [analysis_a.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_a.md)
- **`sweep.run_sweep`, count plan.** `count_plan = solver.solve(rings, 1.0)` lets the solver break count ties at will; see (d). — [analysis_d.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_d.md)
- **`sweep.run_sweep`, wasted solves.** The 2-way plan is re-solved at every p, but its value is always 2p²·M2 because the best 2-way plan does not depend on p. That is 6 of the 13 ILP solves per pool. Solving it once per pool and scaling cuts the solves by about 38% and changes no number. — [sweep.py](file:///Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/sweep.py)
- **Division edge case.** "gain = 0 when two_way == 0" never triggers on averages of ≥ 20 pools here; the lowest mean 2-way is 2.83 at n = 10. Per pool it would hide real gains: at n = 10, 181/1000 pools have no 2-way swap, and 5 of those still have a 3-way ring. — [analyze run](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/)
- **`TISSUE_PASS_CHANCE` vs p.** `pool.py` uses the 0.89 (the "11% positive crossmatch") in two places: to let blood-compatible pairs into the pool and to draw every arrow. p is then a second, independent pass chance applied to every arrow in a chosen ring. The coherent reading is that arrows are the virtual crossmatch (known before matching), and p is the chance the planned transplant really happens: wet crossmatch, illness, withdrawal. If p were meant to be the same crossmatch, the model would count it twice. — [pool.py](file:///Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/pool.py)
- **Homogeneous tissue chance.** Every patient gets the same 0.89 chance, so there are no highly sensitised patients. 24.7% of ordered pairs have an arrow, and 3-way rings reach the blood-group-only ceiling in 336/500 pools. The UK's real pools "were sparser than the random samples … because of the large number of highly sensitised patients". — [Biró, Manlove & Rizzi 2009](https://www.dcs.gla.ac.uk/~pat/jchoco/kidneyExchange/papers/ke.pdf); measured density — [analyze run](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/)
- **Tissue sensitivity (n = 100).** Two versions were run.
  - "Coupled" changes the repo's single constant, which also decides which blood-compatible pairs enter the pool. Run with `run_pools.py --tissue`, which sets `pool.TISSUE_PASS_CHANCE`.
  - "Arrow-only" keeps entry at 0.89 and changes only the chance used to draw arrows. It uses [pool_variant.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/pool_variant.py), a scratch copy of `make_pool` that was verified identical to the repo's in 50/50 seeds at 0.89/0.89, run through [run_arrow.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/run_arrow.py).
  - Results: [tissue_tables.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/tissue_tables.py).
  - The coupled runs were stopped once they had at least 100 pools, to free the machine. The arrow-only runs took 56–57 s (0.5) and 154–156 s (0.7) per 50-pool process.

| setting | pools (seeds) | arrows (share of 9,900) | O donors / O patients per pool | 2-way at p = 1 | 3-way at p = 1 | blood ceiling | gain at p = 1 [95% CI] | exact p* [95% CI] | closed form 2/3 + 0.05/(3·G1) | pools where a 3-way ring helps at every p | by-count = 2-way at p (ties → 2-way / ties → 3-way) | s/pool |
|---|---|---|---|---|---|---|---|---|---|---|---|---|
| coupled 0.50 | 125 (0–124) | 2298 (23.2%) | 25.7 / 42.8 | 68.43 | 79.15 | 79.47 | 15.7% [14.6, 16.7] | 0.743 [0.732, 0.754] | 0.773 | 61 | 0.631 / 0.860 | 4.7 |
| coupled 0.70 | 107 (0–106) | 2683 (27.1%) | 18.0 / 46.8 | 58.97 | 66.22 | 66.42 | 12.3% [11.3, 13.3] | 0.800 [0.790, 0.813] | 0.802 | 5 | 0.667 / 0.880 | 5.8 |
| **baseline 0.89** (repo) | 500 (0–499) | 2447 (24.7%) | 8.0 / 51.4 | 42.30 | 46.83 | 47.25 | 10.7% [10.3, 11.2] | 0.822 [0.816, 0.829] | 0.822 | 1 | 0.666 / 0.829 | 3.8 |
| arrow-only 0.70 | 100 (0–99) | 1940 (19.6%) | 8.3 / 51.6 | 40.92 | 46.49 | 47.12 | 13.6% [12.5, 14.7] | 0.788 [0.778, 0.799] | 0.789 | 2 | 0.665 / 0.798 | 3.1 |
| arrow-only 0.50 | 100 (0–99) | 1384 (14.0%) | 8.3 / 51.6 | 38.72 | 46.10 | 47.12 | 19.1% [17.7, 20.4] | 0.736 [0.726, 0.747] | 0.754 | 24 | 0.642 / 0.724 | 1.1 |

  - **Coupled is a confound.** Lowering the single constant does not make pools harder. It lets far more blood-compatible pairs in: O donors per pool rise from 8.0 to 25.7 at 0.5, so 2-way transplants jump from 42.3 to 68.4. The one constant is doing two jobs that pull in opposite directions.
  - **Arrow-only is the clean test of sparser pools.** 2-way transplants fall (42.3 → 38.7) while 3-way barely moves (46.8 → 46.1), so the 3-way gain rises (10.7% → 19.1%) and p* falls (0.822 → 0.736).
  - **The linear shape survives, mostly.** Most breakpoints are still at λ = 1, but at arrow-only 0.5, 24 of 100 pools have a 3-way ring that helps at every p. The closed form then overstates p* (0.754 against an exact 0.736).

  — [tissue_tables.md](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/tissue_tables.md)
- **`IlpSolver` default MIP gap.** pulp's HiGHS runs with its default gap, but on seeds 0–19 every value matched the gap-0 engine exactly, so there is no observed effect. — [reproduce.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/reproduce.py)
- **Other files.** `rings.find_rings` lists each directed 3-way ring exactly once (`a < b`, `a < c`, `b != c`). `ExactSolver`'s bound (each free family's best share of a ring's value) never underestimates, so it is a valid bound. `GreedySolver` keeps a stable order. `make_pool` draws patient and donor blood groups independently from a donor distribution (Agrawal 2014); real related donors share blood groups more often. That is a modelling limit, not a bug. — [kidney_swap/](file:///Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/)
- **Runtime notes.** `main.py` and INSTRUCTIONS say "about a minute". The saved run took 140 s and the reproduction 29.9 s. The 6-point grid includes p = 0.6 and 0.5, where the expected-value gain is zero by construction. — [web/data/results.js](file:///Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/data/results.js)

### Inferences
- **Biggest risk to the talk.** It is not a code bug. It is the claim built on the by-count line, plus quoting p* from 20 pools without an interval.
- **The "ring fails if any test fails" assumption.** It is pessimistic for 3-way rings that contain an embedded swap, which is about 90% of the useful ones. It is worth one line in the limitations slide.
- **The dense default graph makes p* ≈ 0.82 the high end.** Sparser arrows (arrow-only 0.7 or 0.5) give p* = 0.79 or 0.74. Lowering the existing single constant would wrongly suggest "sparser pools are easier" (42 → 68 transplants per 100), because it floods the pool with O donors.

### Gaps
- No Indian data was found on final-crossmatch or last-minute failure rates to anchor p. The 11% figure in `docs/original_plan.md` is for a positive crossmatch between unrelated pairs, which is a different quantity.

## (f) Ranked recommendations: which experiments to add, and how (beginner-readable, one owner per file)

### Takeaway
In order of value per hour of work:
1. Fix or show the by-count tie-break (Lead and Simulation).
2. Report p* with an interval and the one-line formula p* = 2/3 + 5%/(3·G1) (Simulation and Lead).
3. Add a pool-size table, "hospital vs national" (Lead).
4. Add a "who is left out" table with the O-donor bound (Matching and Generator).
5. Speed up: solve 2-way once per pool (Simulation).
6. Split the tissue constant into "who enters" and "which arrows exist", then run an arrow-density sensitivity check (Generator, plus Lead for the table).

All are targeted additions. Function names below are new, so they do not clash with names fixed in INSTRUCTIONS.md, and no check in `simple_plan/checks/` needs editing.

### Cited Findings
- Every number motivating these recommendations is in sections (a)–(e) above and comes from the scripts in the scratch folder, for example [analyze.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/analyze.py). The UK precedent for a "fewest 3-cycles" or "keep all 2-way swaps" tie-break is in [Biró, Manlove & Rizzi 2009](https://www.dcs.gla.ac.uk/~pat/jchoco/kidneyExchange/papers/ke.pdf).

#### 1. Fix the by-count tie-break (Lead: `ilp.py`; Simulation: `sweep.py`) — highest value
New method on the existing class (no inheritance). Repeating code from `solve` is allowed by the rules.
```python
# ilp.py (Lead)
def solve_by_count(self, rings, prefer):
    """Most transplants. If plans tie, prefer "two_way" swaps or "three_way" rings."""
    # same body as solve(), but the score of ring k is:
    #     score = len(ring) * 1000
    #     if prefer == "two_way" and len(ring) == 2: score = score + 1
    #     if prefer == "three_way" and len(ring) == 3: score = score + 1
```
In `run_sweep`, replace the one `count_plan` line with two plans, `count_plan_two_way_ties` and `count_plan_three_way_ties`. Add the matching row keys and draw both as dashed lines, or a shaded band, on the chart. Slide message: "by count" lies anywhere between p = 0.67 and 0.85, depending only on tie-breaking. Cost: one extra solve per pool. A shorter alternative for Simulation alone is `solver.solve(rings, 0.999)` with a comment. At p = 0.999 a 3-way ring is worth slightly less than 1.5 swaps, so the solver keeps the most transplants and uses the fewest 3-way rings. This gave exactly the fewest-3-way count plan in 60/60 pools at n = 100 ([check_p0999.py](file:///private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/check_p0999.py)). Analytically it is safe while 0.003 × (most possible 3-way rings) < 1, which means up to about n = 1000. The explicit method is still clearer for beginners.

#### 2. Put an interval on p* and show the formula (Simulation: `sweep.py`; Lead: `main.py`)
```python
# sweep.py (Simulation)
def crossover_from_gain_at_one(gain_at_one_percent, threshold=5.0):
    """Because every useful 3-way ring swaps one 2-way swap for one ring with one extra family,
    the gain is gain_at_one * (3p - 2). So it hits the threshold at p = 2/3 + threshold / (3 * gain_at_one)."""
    if gain_at_one_percent <= threshold:
        return None
    return 2 / 3 + threshold / (3 * gain_at_one_percent)

def crossover_for_each_batch(rows_per_batch):
    """rows_per_batch is a list of run_sweep results, one per batch of 20 pools.
    Returns the list of find_crossover answers, so we can print the lowest and highest."""
```
In `main.py` (Lead), loop `for batch in range(10)` with seeds `batch * 20` to `batch * 20 + 19`. Collect `find_crossover(rows)` and print "p* is between X and Y across 10 batches". Also print `crossover_from_gain_at_one(rows[0]["gain_by_expected"])` next to `find_crossover` as a check; the two agree to 4 decimals here. Runtime is about 10 × the current 30–140 s, or about 10 × 20 × 2 solves if only p = 1 is needed for the formula, which is roughly 2 minutes. Measured target: 500 pools gave 0.822 [0.816, 0.829], and 20-pool batches ranged 0.79–0.86.

#### 3. Pool-size table: "one hospital vs national pool" (Lead: `main.py`, using existing functions only)
```python
# main.py (Lead)
def pool_size_table(sizes, pools_per_size):
    """For each pool size, print 2-way and 3-way transplants at p = 1, the gain, and p* from the formula."""
    for n in sizes:                       # e.g. [10, 20, 50, 100, 200]
        two_total = 0
        three_total = 0
        for seed in range(pools_per_size[n]):
            pool = make_pool(n, seed)
            rings = find_rings(pool, 3)
            two_rings = [only rings of length 2]      # written as a plain loop
            two_total = two_total + plan_value(IlpSolver().solve(two_rings, 1.0), 1.0)
            three_total = three_total + plan_value(IlpSolver().solve(rings, 1.0), 1.0)
        # print n, two_total / pools, three_total / pools, gain, crossover_from_gain_at_one(gain)
```
Suggested pools: 200 at n = 10–20, 100 at n = 50, 50 at n = 100, 20 at n = 200. Only 2 solves per pool are needed. In the repo `IlpSolver` a p = 1 solve averaged 0.31 s at n = 100 (500 pools) and 6.1 s at n = 200 (120 pools), under heavy machine load. Skip n = 400 in class: one exact pool took 8–12 minutes even with the fast engine. The slide is Table B2: national 2-way beats hospital 3-way.

#### 4. "Who is left out" table and the O-donor bound (Matching: `rings.py`; Generator: `pool.py`)
```python
# rings.py (Matching)
def families_left_out(pool, plan):
    """Return the list of families that are not in any ring of the plan."""
    # put every family id in the plan into a set; loop over pool.families; keep the ones not in the set

# pool.py (Generator)
def count_blood_pair_types(families):
    """Return a dict like {"O-A": 12, "A-B": 7, ...} (patient blood - donor blood)."""

def o_donor_shortfall(pool):
    """O patients minus O donors (never below 0): at least this many O patients
    stay unmatched, whatever algorithm or ring length we use."""
```
`main.py` prints the left-out table for the 2-way plan and the 3-way plan at p = 1 and p = 0.7. Expected result for 100 × 500: 57.7 and 53.2 left out, of which 76% and 82% are O patients with non-O donors; shortfall 43.4 of 51.4 O patients.

#### 5. Solve the 2-way plan once per pool (Simulation: `sweep.py`) — speed, no number changes
```python
two_way_plan = solver.solve(two_way_rings, 1.0)      # before the p loop, once per pool
# inside the p loop:
two_way_totals[p] = two_way_totals[p] + plan_value(two_way_plan, p)
```
The best 2-way plan maximises the number of swaps whatever p is, so this gives identical results with about 38% fewer solves. Worth adding a comment that says why.

#### 6. Tissue-chance sensitivity (Generator: `pool.py`)
Do **not** just change the one constant: that confounds pool entry with arrow density (see (e)). Split it into two plainly named constants and one optional argument:
```python
# pool.py (Generator)
OWN_PAIR_TISSUE_PASS_CHANCE = 0.89     # decides which blood-compatible pairs need a swap (enter the pool)
TISSUE_PASS_CHANCE = 0.89              # keep the old name: chance an arrow exists between two different families

def make_pool(n, seed, arrow_pass_chance=TISSUE_PASS_CHANCE):
    # ... entry test uses OWN_PAIR_TISSUE_PASS_CHANCE ...
    # ... arrow test uses arrow_pass_chance ...
```
Existing calls to `make_pool(n, seed)`, and the checks, would get identical pools: the scratch copy reproduced the repo's pools in 50/50 seeds. `main.py` (Lead) can then add `tissue_sensitivity_table([0.5, 0.7, 0.89])`, printing 2-way, 3-way and p* per setting. That is 100 pools × 3 settings at about 13 solves each with the repo code. Measured target: p* = 0.736, 0.788 and 0.822. Slide message: "the sparser the compatibility graph (more sensitised patients), the more 3-way rings are worth, so our 0.82 is a conservative upper end."

### Inferences
- Items 1–2 change what the deck can honestly claim. Item 3 changes the policy story (pool nationally first). Item 4 is the fairness slide. Item 5 is cheap supporting work. Item 6 bounds the headline from below: p* would be about 0.74–0.79 in sparser pools.
- Not recommended: copying the research engine into the repo. Its parametric hull search and direct `highspy` calls break the beginner-readability rule. The closed-form formula gives the team the same insight in two lines.

### Gaps
- Recommendation 6's result depends on runs whose sample sizes are listed in (e). Nothing here models altruistic donors or chains, which RSU point to as the only way to help O patients.
