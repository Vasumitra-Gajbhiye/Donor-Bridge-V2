# Recourse (back-arcs), night-before Monte Carlo, and a Saidman-calibrated generator: measured effects on the DonorBridge answer

All experiments ran on 2 Dec 2026 from the repo root with `uv run python <script>` (Python 3.11, pulp 2.9.0, highspy 1.16.0). No repo file was changed. Scripts and raw outputs are in
`/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/`
(below, `EXP/` is short for that folder; `EXP/out/` holds every printed table and JSON). The scratch scripts import the repo's own `pool.py`, `rings.py`, `ilp.py`, `sweep.py` unchanged.

**Solver used in the scratch scripts.** To fit thousands of re-solves into the time budget, the scripts call HiGHS directly (same set-packing ILP as `kidney_swap/ilp.py`, no pulp file I/O), plus a small exact branching solver for tiny re-solve sub-problems. Checks: the direct-HiGHS plan value equalled `IlpSolver` exactly (max difference 0.0 over 5 pools × p ∈ {1.0, 0.8, 0.6}), and the small solver matched HiGHS on 300 random instances (max difference 9e-16) — [EXP/common.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/common.py).

**Baseline reproduced.** Current repo model (`make_pool(100, seed)`, seeds 0–19, TISSUE_PASS_CHANCE 0.89): 2-way 43.50, 3-way 48.15 at p = 1 (+10.7%); p* = 0.823 — identical to `web/data/results.js` (crossover 0.8226) — [EXP/out/exp1_t089_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t089_20.txt). Per-pool spread of the p = 1 gain: mean 10.9%, SD 6.2%, SE 1.4% (20 pools).

---

## Q1. Back-arcs: how common are they, what is a 3-ring with an embedded 2-way worth, and how does p* move?

### Takeaway
In the current model 96% of all 3-cycles (and ~88–92% of the 3-cycles the plans actually pick) contain at least one back-arc, because the graph is dense (25.6% of possible arrows exist). If a failed 3-ring is allowed to fall back to its embedded 2-way swap, a 3-ring with one back-arc is worth 3p³ + 2p²(1−p²) instead of 3p³, and the recourse-aware optimiser's 3-way gain never drops below 5%: it rises from +10.7% at p = 1 to +28.2% at p = 0.5, so the p* crossover disappears. The same happens in the Saidman-calibrated pools (95% of 3-cycles have a back-arc; gain +19.6% at p = 1 rising to +44.7% at p = 0.5). Caveat: this closed form gives only the 3-way side a backup; the Monte Carlo (Q2) gives both sides a fair re-solve.

### Cited Findings

**UK practice (literature)**
- The UK definition (NHSBT Kidney Advisory Group, as published by Manlove & O'Malley): a 3-cycle a→b→c→a "contains a back-arc" if, e.g., b→a also exists, giving an "embedded 2-cycle"; an "effective 2-cycle" is a 2-cycle or a 3-cycle with at least one back-arc — [Manlove & O'Malley 2014, JEA 19(2) 2.6, accepted version](https://eprints.gla.ac.uk/99667/1/99667.pdf)
- Rationale given: "A back-arc can be seen as a form of fault-tolerance in a 3-cycle"; if the third pair drops out, the pairwise exchange inside it "might still be able to proceed" — [Manlove & O'Malley](https://eprints.gla.ac.uk/99667/1/99667.pdf)
- UK optimality, in order: (1) maximise effective 2-cycles; (2) maximise size; (3) minimise 3-cycles; (4) maximise back-arcs in the 3-cycles; (5) maximise total weight — [Manlove & O'Malley, Definition 1](https://eprints.gla.ac.uk/99667/1/99667.pdf)
- 3-way exchanges were allowed in the UK scheme from April 2008, subject to first maximising effective 2-cycles; on 18 real runs, dropping criterion 1 would have added only 1 transplant, and requiring plain 2-cycles first would have cost 27 — [Manlove & O'Malley §5.2, §5.4](https://eprints.gla.ac.uk/99667/1/99667.pdf)
- The same paper notes the expected-utility alternative: "the expected utility of a cycle can take into account back-arcs, and thus the potential for an embedded 2-cycle contained in a 3-cycle to proceed if the 3-cycle fails" — [Manlove & O'Malley, Future work](https://eprints.gla.ac.uk/99667/1/99667.pdf)
- Real UK pools were sparse. Table 1 (18 runs, Jul 2008–Oct 2012): 83–215 vertices, 628–3,315 arcs. **My calculation** from Table 1: arc density 5.2%–9.8%, mean 7.1%. Across the 18 runs, 325 transplants were identified and 188 happened (57.8%) — [Manlove & O'Malley Tables 1–2](https://eprints.gla.ac.uk/99667/1/99667.pdf)

**Exact formulas (derived here, checked by brute-force enumeration)**

Model: every arc (ring arcs and back-arcs) passes independently with chance p. If all 3 ring arcs pass → 3 transplants. Otherwise, if some embedded 2-cycle has both its arcs passing → 2 (any two embedded 2-cycles share a family, so only one can go).
- 0 back-arcs: E = 3p³
- 1 back-arc: E = 3p³ + 2p²(1 − p²)
- 2 back-arcs: E = 3p³ + 2(2p² − 3p⁴ + p⁵)
- 3 back-arcs: E = 3p³ + 2(3p² − 6p⁴ + 3p⁵)
- A brute-force sum over all 2^(3+b) arc outcomes matched these to 9e-16 — [EXP/exp1b_formulas.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/exp1b_formulas.py)

| p | 2-cycle 2p² | 3-ring, 0 back-arcs | 1 back-arc | 2 back-arcs | 3 back-arcs |
|---|---|---|---|---|---|
| 1.0 | 2.000 | 3.000 | 3.000 | 3.000 | 3.000 |
| 0.9 | 1.620 | 2.187 | 2.495 | 2.671 | 2.717 |
| 0.8 | 1.280 | 1.536 | 1.997 | 2.294 | 2.427 |
| 0.7 | 0.980 | 1.029 | 1.529 | 1.885 | 2.096 |
| 0.6 | 0.720 | 0.648 | 1.109 | 1.466 | 1.719 |
| 0.5 | 0.500 | 0.375 | 0.750 | 1.062 | 1.312 |

- Break-evens ([EXP/exp1b_formulas.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/exp1b_formulas.py)):
  - Against its own embedded 2-cycle, a 3-ring with a back-arc always wins (difference 3p³ − 2p⁴ = p³(3 − 2p) > 0). Without the back-arc it only wins when 3p³ > 2p², i.e. p > 2/3.
  - Per family, a 3-ring with no back-arc never beats a 2-cycle (p³ < p²). With 1 back-arc it breaks even at exactly p = 0.5. With 2 or 3 back-arcs it beats a 2-cycle per family at every p in (0, 1).

**Back-arc shares in the pools (measured)**

| Pool model (n = 100) | Arc density | All 3-cycles with ≥1 back-arc (0/1/2/3 %) | 3-cycles in count plan (p = 1) with ≥1 back-arc | 3-cycles in k·p^k plan, p = 0.9 / 0.8 / 0.7 | Source |
|---|---|---|---|---|---|
| Current repo model, tissue 0.89 (20 pools) | 25.6% | 96.2% (4/38/45/13) | 87.6% | 90.3% / 90.3% / 91.4% | [EXP/out/exp1_t089_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t089_20.txt) |
| Repo model, tissue 0.70 | 27.6% | 88.6% | 76.4% | 81.7% / 80.6% / 71.2% | [EXP/out/exp1_t0.70_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t0.70_20.txt) |
| Repo model, tissue 0.80 | 27.4% | 92.7% | 80.9% | 78.4% / 80.2% / 86.2% | [EXP/out/exp1_t0.80_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t0.80_20.txt) |
| Repo model, tissue 0.95 | 22.4% | 97.7% | 97.6% | 100% / 91.8% / 98.0% | [EXP/out/exp1_t0.95_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t0.95_20.txt) |
| Saidman generator, US ABO (100 pools) | 26.6% | 95.2% (5/37/46/12) | 81.7% | 78.2% / 76.8% / 76.0% | [EXP/out/exp3_sweep_us_100.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_sweep_us_100.txt) |
| Saidman generator, India ABO (100 pools) | 25.2% | 94.0% (6/43/42/9) | 77.9% | 74.4% / 75.1% / 75.0% | [EXP/out/exp3_sweep_india_100.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_sweep_india_100.txt) |
| Saidman, US, local-patient PRA mix 47/18/36 (50 pools) | 20.8% | 90.4% | 62.9% | 57.9% / 57.1% / 58.7% | [EXP/out/exp4_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp4_summary.md) |
| Saidman, US, arcs thinned to UK-like density (keep 27%, 50 pools) | 7.3% | 38.7% (61/33/6/0) | 29.1% | 29.0% / 28.3% / 29.1% | [EXP/out/exp4_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp4_summary.md) |

- The UK-style plan (Definition 1, criteria 1–4, done as a weighted sum) picks 3-cycles that all have a back-arc in the repo model (100% of 93 chosen 3-cycles), and 97.7% in Saidman-US pools. It reaches the same size as the count plan in the repo model (48.15). In Saidman pools it gives up a little size: 59.30 vs 59.88 (US), 60.34 vs 60.89 (India) — [EXP/out/exp1_t089_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t089_20.txt), [EXP/out/exp3_sweep_us_100.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_sweep_us_100.txt)

**Sweep with recourse-aware values (closed form, current model, 20 pools, seeds 0–19)**

Columns: "exp" = the repo's plan, picked and scored by k·p^k. "exp + recourse" = the same plan, scored allowing the embedded 2-way to proceed. "recourse-aware" = the plan picked and scored with the back-arc values. "UK + recourse" = the p-free UK-style plan, scored with recourse. Gains are against 2-way-only, which has no recourse. Source: [EXP/out/exp1_t089_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t089_20.txt).

| p | 2-way | exp (k·p^k) | gain | exp + recourse | gain | recourse-aware | gain | count plan | gain | count + recourse | gain | UK + recourse | gain |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| 1.0 | 43.50 | 48.15 | 10.7% | 48.15 | 10.7% | 48.15 | 10.7% | 48.15 | 10.7% | 48.15 | 10.7% | 48.15 | 10.7% |
| 0.9 | 35.23 | 37.87 | 7.5% | 39.44 | 11.9% | 40.49 | 14.9% | 36.66 | 4.0% | 39.71 | 12.7% | 39.76 | 12.8% |
| 0.8 | 27.84 | 29.03 | 4.3% | 31.38 | 12.7% | 33.07 | 18.8% | 27.11 | −2.6% | 31.77 | 14.1% | 31.97 | 14.8% |
| 0.7 | 21.32 | 21.54 | 1.1% | 24.24 | 13.7% | 26.05 | 22.2% | 19.34 | −9.3% | 24.48 | 14.8% | 24.85 | 16.6% |
| 0.6 | 15.66 | 15.66 | 0.0% | 15.66 | 0.0% | 19.61 | 25.2% | 13.17 | −15.9% | 17.98 | 14.8% | 18.48 | 18.0% |
| 0.5 | 10.88 | 10.88 | 0.0% | 10.88 | 0.0% | 13.94 | 28.2% | 8.42 | −22.6% | 12.40 | 14.0% | 12.94 | 19.0% |

p* (gain < 5%), current model:

| Plan | p*, team grid (0.1 steps) | p*, fine grid (0.02 steps) |
|---|---|---|
| exp (headline) | 0.823 | 0.823 |
| exp + recourse | 0.636 | 0.667 |
| recourse-aware | none (stays ≥5% to 0.5) | none |
| count | 0.915 | 0.915 |
| count + recourse | none | none |
| UK + recourse | none | none |

The 0.667 for "exp + recourse" is the point where the k·p^k optimiser stops choosing any 3-cycle (below p = 2/3), not a smooth decline.

- Saidman-calibrated pools give the same picture (100 pools each), from [EXP/out/exp3_sweep_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_sweep_summary.md):

| Saidman pools | Recourse-aware gain at p = 1 / 0.8 / 0.5 | UK + recourse gain at p = 1 / 0.5 | exp + recourse p* (fine grid) | Recourse-aware p* |
|---|---|---|---|---|
| US ABO | +19.6% / +30.9% / +44.7% | +18.4% / +28.1% | 0.664 | none |
| India ABO | +22.0% / +30.5% / +40.3% | +20.9% / +30.0% | 0.664 | none |

### Inferences
- The back-arc result is mostly a density effect. At 25% arc density, almost every 3-cycle has a reverse arrow. A recourse-aware optimiser then buys a backup 2-way for free, and per family a 2- or 3-back-arc ring beats a 2-cycle at every p. That is why the gain grows as p falls.
- The closed form flatters 3-way, because the 2-way-only policy gets no backup. A large part of the gain comes from "crossmatching more arrows" (the back-arc is tested after the failure), not from the 3-way ring itself. Present it as "the UK-style rule", not as proof that 3-ways get better when tests fail more. Q2 gives the fair, symmetric comparison.
- The UK-style plan is a good beginner-friendly middle path. It is p-free, keeps 100% of the count plan's size in the repo model, and scored with recourse it stays at +10.7% to +19% at every p.
- How the headline changes: "3-way rings add ≥5% only above p ≈ 0.82" becomes "if a failed 3-way can fall back to its embedded 2-way (as the UK allows), 3-way rings never fall below +5% in our pools".

### Gaps
- I did not find or read the current NHSBT operating documents. The UK criteria above are as published for 2008–2014 and may have changed since.
- The independence assumption treats the back-arc crossmatch as a fresh test with the same p. Real back-arc tests are correlated with the failed arc (same patient's antibodies), so the real benefit is probably smaller. No data was found to size this.
- Only arc failures are modelled. Manlove & O'Malley's rationale is mainly vertex failures (illness or withdrawal), which this model does not cover.

---

## Q2. Monte Carlo of night-before failures: does it match k·p^k, how much does re-solving add, and does the winning policy change?

### Takeaway
With no recourse, the simulation reproduces k·p^k exactly: all 25 policy × p cells are within ±2.1 standard errors, and the largest gap is 0.07 transplants. Giving both sides a realistic internal re-solve (failed-ring families re-matched among themselves, using arrows not known to fail) recovers 51–75% of the lost transplants at p = 0.8–0.9. This lifts the 3-way gain to about +13% at p = 0.8–0.9 and moves the k·p^k policy's p* from 0.83 to about 0.61. A recourse-aware or UK-style plan never drops below +9% (re-solve) or +6.7% (full re-solve including unmatched families). The count-maximising plan still loses below p ≈ 0.73–0.81.

### Cited Findings

**Set-up (all from [EXP/exp2_monte_carlo.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/exp2_monte_carlo.py))**
- Repo pools `make_pool(100, seed)`, seeds 0–19, tissue 0.89; p ∈ {0.9, 0.8, 0.7, 0.6, 0.5}.
- Each future samples every arrow of the pool once (pass with chance p), with RNG `numpy.default_rng([seed, round(100p), 2026])`. All policies are scored on the same futures.
- Futures per pool and p: 1,000 for variants (a) and (b1); 100 for the re-solve variants (b2), (b3), (c), because of runtime.
- Policies:
  - two = max 2-cycles (p-free)
  - count = max transplants at p = 1
  - exp = k·p^k at the true p (repo headline)
  - rec = recourse-aware values
  - uk = UK-style lexicographic plan
- Recourse variants:
  - (a) none
  - (b1) embedded 2-cycle fallback only
  - (b2) one realistic internal re-solve over failed-ring families, using arrows not known to fail; ring weight k·p^(untested arcs), or k for the count policy; then the new rings must pass their sampled tests
  - (b3) oracle internal re-solve using only arrows that truly pass (upper bound)
  - (c) like (b2), but over failed-ring families plus the families the plan left unmatched
- The 2-way policy re-solves with 2-cycles only.
- Runtimes (10 processes): 114.2 s (p 0.9, 0.8), 382.8 s (p 0.7, 0.6), 148.1 s (p 0.5) — [EXP/out/exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md)

**Mean transplants per 100-family pool (20 pools)**

Source: [EXP/out/exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md). The ± values are standard errors of the 20-pool mean.

| p | policy | exact k·p^k | MC (a) ± SE | closed-form recourse | MC (b1) | MC (b2) internal re-solve | MC (b3) oracle | MC (c) incl. unmatched |
|---|---|---|---|---|---|---|---|---|
| 0.9 | two | 35.23 | 35.28 ± 0.03 | 35.23 | 35.28 | 39.91 | 40.55 | 41.46 |
| 0.9 | count | 36.66 | 36.70 ± 0.03 | 39.71 | 39.73 | 45.03 | 46.93 | 45.38 |
| 0.9 | exp | 37.87 | 37.86 ± 0.03 | 39.44 | 39.45 | 45.22 | 46.65 | 45.67 |
| 0.9 | rec | 36.88 | 36.88 ± 0.03 | 40.49 | 40.48 | 45.36 | 47.01 | 45.96 |
| 0.9 | uk | 37.87 | 37.82 ± 0.03 | 39.76 | 39.72 | 45.28 | 46.73 | 45.82 |
| 0.8 | two | 27.84 | 27.90 ± 0.03 | 27.84 | 27.90 | 35.86 | 39.29 | 37.25 |
| 0.8 | count | 27.11 | 27.11 ± 0.04 | 31.77 | 31.78 | 39.11 | 46.97 | 38.99 |
| 0.8 | exp | 29.03 | 29.06 ± 0.04 | 31.38 | 31.37 | 40.62 | 46.69 | 41.08 |
| 0.8 | rec | 27.46 | 27.39 ± 0.04 | 33.07 | 33.01 | 40.60 | 47.02 | 41.02 |
| 0.8 | uk | 29.03 | 29.01 ± 0.04 | 31.97 | 31.96 | 40.78 | 46.83 | 41.13 |
| 0.7 | two | 21.32 | 21.29 ± 0.03 | 21.32 | 21.29 | 30.55 | 38.02 | 31.62 |
| 0.7 | count | 19.34 | 19.33 ± 0.04 | 24.48 | 24.46 | 31.51 | 46.78 | 31.38 |
| 0.7 | exp | 21.54 | 21.54 ± 0.04 | 24.24 | 24.22 | 34.33 | 46.56 | 34.61 |
| 0.7 | rec | 19.91 | 19.94 ± 0.04 | 26.05 | 26.09 | 34.23 | 46.76 | 34.34 |
| 0.7 | uk | 21.54 | 21.53 ± 0.04 | 24.85 | 24.83 | 34.33 | 46.60 | 34.36 |
| 0.6 | two | 15.66 | 15.67 ± 0.03 | 15.66 | 15.67 | 24.36 | 36.15 | 25.10 |
| 0.6 | count | 13.17 | 13.16 ± 0.03 | 17.98 | 17.95 | 23.35 | 46.29 | 23.17 |
| 0.6 | exp | 15.66 | 15.71 ± 0.03 | 15.66 | 15.71 | 25.34 | 41.47 | 26.23 |
| 0.6 | rec | 13.46 | 13.47 ± 0.03 | 19.61 | 19.61 | 26.97 | 46.07 | 27.00 |
| 0.6 | uk | 15.33 | 15.34 ± 0.03 | 18.48 | 18.49 | 27.35 | 46.16 | 27.53 |
| 0.5 | two | 10.88 | 10.85 ± 0.03 | 10.88 | 10.85 | 18.12 | 33.32 | 18.68 |
| 0.5 | count | 8.42 | 8.39 ± 0.03 | 12.40 | 12.37 | 15.88 | 45.26 | 15.83 |
| 0.5 | exp | 10.88 | 10.84 ± 0.03 | 10.88 | 10.84 | 18.66 | 40.47 | 19.58 |
| 0.5 | rec | 8.78 | 8.79 ± 0.03 | 13.94 | 13.90 | 19.78 | 43.94 | 19.93 |
| 0.5 | uk | 10.29 | 10.27 ± 0.03 | 12.94 | 12.92 | 20.32 | 45.01 | 20.29 |

- Standard errors for (b2) and (c) are 0.04–0.12 — [EXP/out/exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md)
- MC (a) minus exact ranged from −0.07 to +0.06 transplants (−1.7 to +2.1 SE). MC (b1) matched the closed-form recourse value equally well (e.g. rec at p = 0.8: 33.01 vs 33.07) — [EXP/out/exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md)

**Gain over 2-way-only, same recourse rule on both sides**

Source: [EXP/out/exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md). The p = 1.0 column is exact (no failures).

| variant | policy | p=1.0 | 0.9 | 0.8 | 0.7 | 0.6 | 0.5 | p* |
|---|---|---|---|---|---|---|---|---|
| a (no recourse) | exp | 10.7 | 7.3 | 4.1 | 1.1 | 0.2 | 0.0 | 0.827 |
| a | count | 10.7 | 4.0 | −2.8 | −9.2 | −16.0 | −22.6 | 0.915 |
| a | rec | 10.7 | 4.6 | −1.8 | −6.4 | −14.0 | −18.9 | 0.907 |
| a | uk | 10.7 | 7.2 | 3.9 | 1.1 | −2.1 | −5.3 | 0.832 |
| b1 (embedded 2-way) | exp | 10.7 | 11.8 | 12.4 | 13.7 | 0.2 | 0.0 | 0.635 |
| b1 | rec | 10.7 | 14.7 | 18.3 | 22.5 | 25.2 | 28.1 | none ≥0.5 |
| b1 | uk | 10.7 | 12.6 | 14.5 | 16.6 | 18.0 | 19.1 | none |
| b1 | count | 10.7 | 12.6 | 13.9 | 14.9 | 14.5 | 14.1 | none |
| b2 (internal re-solve) | exp | 10.7 | 13.3 | 13.3 | 12.4 | 4.0 | 3.0 | 0.612 |
| b2 | rec | 10.7 | 13.7 | 13.2 | 12.1 | 10.7 | 9.1 | none |
| b2 | uk | 10.7 | 13.5 | 13.7 | 12.4 | 12.3 | 12.1 | none |
| b2 | count | 10.7 | 12.8 | 9.1 | 3.1 | −4.2 | −12.4 | 0.731 |
| b3 (oracle) | exp | 10.7 | 15.0 | 18.8 | 22.5 | 14.7 | 21.5 | none |
| c (re-solve incl. unmatched) | exp | 10.7 | 10.2 | 10.3 | 9.5 | 4.5 | 4.9 | 0.610 |
| c | rec | 10.7 | 10.9 | 10.1 | 8.6 | 7.6 | 6.7 | none |
| c | uk | 10.7 | 10.5 | 10.4 | 8.7 | 9.7 | 8.6 | none |
| c | count | 10.7 | 9.5 | 4.7 | −0.8 | −7.7 | −15.2 | 0.807 |

- Share of transplants lost to failures that a re-solve wins back — [EXP/out/exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md):

| p | 2-way (b2 / c) | exp (b2 / c) | rec (b2 / c) |
|---|---|---|---|
| 0.9 | 56% / 75% | 72% / 76% | 75% / 80% |
| 0.8 | 51% / 60% | 61% / 63% | 63% / 65% |
| 0.7 | 41% / 46% | 48% / 49% | 51% / 51% |
| 0.6 | 31% / 34% | 34% / 38% | 39% / 40% |
| 0.5 | 22% / 24% | 24% / 27% | 29% / 30% |

- Winning policy:
  - Without recourse, exp (= uk at p ≥ 0.7) is best at every p.
  - With an internal re-solve (b2):
    - p = 0.8: uk 40.78, exp 40.62 and rec 40.60 are tied; count 39.11; two 35.86.
    - p = 0.6: uk 27.35 > rec 26.97 > exp 25.34 > two 24.36 > count 23.35.
    - p = 0.5: uk 20.32 > rec 19.78 > exp 18.66 > two 18.12 > count 15.88.
  - Source: [EXP/out/exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md)

**Night-before edge-case demo (deterministic: one named arc fails, all others pass)** — [EXP/exp2b_night_before_demo.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/exp2b_night_before_demo.py)
- Pool `make_pool(10, seed=1)`. Families (patient/donor): 1 O/B, 2 A/B, 3 B/A, 4 B/O, 5 A/AB, 6 O/A, 7 A/B, 8 O/AB, 9 B/B, 10 A/B.
- Plan picked at p = 0.8 by k·p^k: [(2, 9, 3), (4, 6, 10)]. Expected 3.072; 6 transplants if every test passes.
- Ring (4, 6, 10) has back-arc 4→10, so it contains the embedded 2-way (4, 10).
- The night before, the crossmatch on arrow 6→10 is positive, so ring (4, 6, 10) is cancelled:
  - No recourse: 3 transplants (lose 3).
  - Re-solve over the 3 freed families: (4, 10) proceeds, recovering 2.
  - Re-solve over freed + unmatched families {1, 4, 5, 6, 7, 8, 10}: new ring (4, 6, 7) (arrows 4→6, 6→7, 7→4), recovering all 3.
- Alternative, smaller demo: `make_pool(8, seed=11)`, plan [(1, 8, 4), (2, 6, 3)]. Arrow 2→6 fails; embedded (3, 6) recovers 2; re-solve with unmatched finds (2, 5, 3) and recovers 3.

**Real-world failure context (literature)**
- In the UNOS exchange (Oct 2010–Nov 2012), about 7% of recommended matches became transplants and 93% failed. Of the failures, 44% were themselves the reason; 36% of those (about 16% of all matches) were positive crossmatches. The authors infer about 30% of crossmatches came back negative and simulate a constant 70% edge-failure rate — [Dickerson, Procaccia & Sandholm, Failure-Aware Kidney Exchange, Management Science 65(4) 2019](https://par.nsf.gov/servlets/purl/10120603)
- Their failure-aware cycle utility is u(c) = (Σ w_e)·Π q_e, the same idea as the repo's k·p^k — [Dickerson et al. 2019 §2.2.1](https://par.nsf.gov/servlets/purl/10120603)
- On 161 UNOS match runs, failure-aware matching added an expected 0.15 transplants per run (constant 70% failure) and 1.38 per run (bimodal failures) over maximum-weight matching — [Dickerson et al. 2019 §4.2](https://par.nsf.gov/servlets/purl/10120603)
- Citation fix for the team: `docs/original_plan.md` links "failure-aware kidney exchange" to arXiv 1606.01623. That arXiv id is actually "Position-Indexed Formulations for Kidney Exchange" (Dickerson, Manlove, Plaut, Sandholm, Trimble, EC-16) — [arXiv 1606.01623](https://arxiv.org/abs/1606.01623). The failure-aware paper is doi 10.1287/mnsc.2018.3026 — [INFORMS](https://pubsonline.informs.org/doi/10.1287/mnsc.2018.3026)

### Inferences
- The simulation is a strong correctness check for the talk: "we simulated 1,000 nights per pool and the average matched our formula to within 0.07 transplants".
- Re-solving is worth far more than the choice between k·p^k and count. At p = 0.8 an internal re-solve adds 8–12 transplants per 100-family pool to every policy. But it adds slightly more to 3-way policies, so the 3-way gain roughly triples (4.1% → 13.3%).
- With symmetric recourse, the defensible headline becomes: "with no second chance, 3-way stops paying below p ≈ 0.83. If failed families are re-matched the night before (the original plan's stress test), it pays down to p ≈ 0.6 for a k·p^k planner, and always for a UK-style or back-arc-aware planner. Count-maximising plans still backfire below p ≈ 0.73–0.81."
- Recovery is high because the simulated graphs are dense (25% of possible arrows). In UK-like sparse pools (about 7%), recovery would be lower. This was not measured here (see Gaps).
- A night-before re-solve also needs new crossmatches done in time. Real programmes often defer recovery to the next run, so treat (b2) and (c) as optimistic for a same-night scenario.

### Gaps
- The Monte Carlo ran only on the repo model, not on Saidman or sparse pools. A full run on Saidman pools would take about 10 more minutes, and I skipped it to deliver these notes. The Saidman recourse figures in Q1 and Q3 are closed-form (b1-type) only.
- Re-solve variants used 100 futures per pool (2,000 per p), not 1,000, to stay under 10 minutes per run.
- No multi-round recourse (re-solve again after a re-solve fails) and no vertex (donor or patient) dropout.
- No Indian data on how often planned swaps fail was found, so the right p for India is unknown.

---

## Q3. Does a Saidman-style PRA generator reproduce the published benchmark, and how does it move the gain and p* (US vs India ABO; vs current model and the prototype)?

### Takeaway
A roughly 100-line Saidman-style generator reproduces Saidman et al.'s Table 6 almost exactly:
- 100 incompatible pairs, 500 pools: 2-way 49.89 vs published 49.77; 2+3-way 59.84 vs 59.78 (+20.0% vs +20.1%).
- 25 pairs: 8.88 vs 8.86 and 11.40 vs 11.27.

Under it:
- The 3-way gain at p = 1 doubles from the current +10.7% to +20.0% (US) and +21.3% (India).
- p* falls from 0.82 to 0.74 (US) and 0.73 (India).
- This matches the team's earlier prototype (+21%, p* ≈ 0.73).

The current uniform model's p* is insensitive to TISSUE_PASS_CHANCE between 0.70 and 0.89 (0.81–0.82) but jumps to 0.92 at 0.95.

### Cited Findings

**Saidman et al. (2006) parameters (OPTN/SRTR simulation)** — [Saidman et al., Transplantation 81(5):773–782](https://stanford.edu/~alroth/papers/SaidmanRothSonmezUnverDelmonico.Transplantation.2006.pdf)
- Patient blood type (Table 5): O 48.14%, A 33.73%, B 14.28%, AB 3.85%. The text says a single US ABO distribution is used and "each patient and donor belongs to this composite race", so donors use the same mix.
- Patient sex (Table 5): female 40.90%, male 59.10%.
- Unrelated living donors (Table 5): spouse 48.97%, other 51.03%. The first simulation (Table 6) uses only non-blood-related pairs.
- PRA distribution (Table 5): low 70.19%, medium 20.00%, high 9.81%.
- Positive crossmatch chance with a random donor: low PRA (<10%) 5%, medium (10–80%) 45%, high (>80%) 90%.
- Spousal adjustment: female patient with husband donor has a positive crossmatch about 33% of the time, vs about 11% for random pairs. Modelled as a negative-crossmatch chance of 75% of the random-donor value: PRA* = 100 − 0.75(100 − PRA).
- Pool entry: a pair is included only if blood-type incompatible or crossmatch positive. Pairs are generated until n = 25 or 100 incompatible pairs exist. On average 48 (198) pairs were needed for 25 (100) incompatible pairs. 500 random populations per size.
- Table 6 totals (SD in parentheses):

| n | 2-way | 2+3-way | Unrestricted |
|---|---|---|---|
| 25 | 8.86 (3.49) | 11.272 (4.00) | 11.992 (3.95) |
| 100 | 49.768 (7.36) | 59.78 (7.45) | 60.456 (7.30) |

- Table 7 (adds blood-related donors), n = 100: 54.188 / 66.626 / 67.306.
- In the n = 100 maximal 2+3-way solutions, 49% of matched patients were in 3-way exchanges. High-PRA patients are about 18% of incompatible pairs. O patients are 59% of patients in incompatible pairs.
- The team's prototype reported 48.5 (2-way) and 58.2 (3-way) on US settings, against Saidman's 49.8 / 59.8. Its India table had 52.00 → 63.00 (+21.2%) at p = 1, +9.3% at p = 0.8 and +3.5% at p = 0.7 — [docs/original_plan.md](../../docs/original_plan.md)

**Reproduction (500 pools each, p = 1)**

Source: [EXP/out/exp3_calib_500.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_calib_500.txt); runtime 27.3 s for all four rows; seeds 0–499.

| Generator / size | 2-way mean (SD) | 2+3-way mean (SD) | 3-way gain | Pairs drawn per pool | Arc density | High-PRA patients | O patients |
|---|---|---|---|---|---|---|---|
| Ours, US, n = 25 | 8.880 (3.22) | 11.400 (3.83) | +28.4% | 47.9 | 26.6% | 4.3 | 14.7 |
| Saidman Table 6, n = 25 | 8.86 (3.49) | 11.272 (4.00) | +27.2% | 48 | – | – | – |
| Ours, US, n = 100 | 49.888 (7.10) | 59.842 (7.22) | +20.0% | 190.5 | 26.6% | 17.5 | 58.8 |
| Saidman Table 6, n = 100 | 49.768 (7.36) | 59.78 (7.45) | +20.1% | 198 | – | ~17.7 (Table 8 sum) | ~59% |
| Ours, India ABO, n = 25 | 9.072 (3.19) | 11.518 (3.77) | +27.0% | 44.0 | 25.2% | 4.0 | 11.8 |
| Ours, India ABO, n = 100 | 50.376 (7.35) | 61.110 (7.66) | +21.3% | 175.7 | 25.3% | 16.1 | 47.2 |

India ABO mix used: O 37.12, A 22.88, B 32.26, AB 7.74 (the repo's `INDIA_BLOOD_MIX`, Agrawal et al. 2014) — [kidney_swap/pool.py](../../kidney_swap/pool.py)

**p sweeps with the Saidman generator (100 pools, seeds 0–99, n = 100; fine grid 1.00 → 0.50 in 0.02 steps)**

Sources: [EXP/out/exp3_sweep_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_sweep_summary.md). Runtimes 324.8 s (US, run alongside the Monte Carlo), 145.7 s (India), 116.7 s (India, female 22.7%).

Gain over 2-way-only (k·p^k plans):

| Model | 2-way at p = 1 | 3-way at p = 1 | p = 1 | p = 0.9 | p = 0.8 | p = 0.7 | p = 0.6 |
|---|---|---|---|---|---|---|---|
| Current repo model (tissue 0.89, 20 pools) | 43.50 | 48.15 | +10.7% | 7.5% | 4.3% | 1.1% | 0.0% |
| Saidman US | 50.08 | 59.88 | +19.6% | 13.9% | 8.3% | 2.7% | 0.8% |
| Saidman India | 49.90 | 60.89 | +22.0% | 15.7% | 9.5% | 3.3% | 1.1% |
| Saidman India, female share 22.7% | 48.44 | 59.29 | +22.4% | 15.9% | 9.5% | 3.1% | 0.9% |
| Team prototype (docs/original_plan.md) | 52.00 | 63.00 | +21.2% | 15.1% | 9.3% | 3.5% | 1.4% |

Crossovers and uncertainty:

| Model | p* (exp) | p* on half-samples | p* (count plan) | Recourse-aware p* |
|---|---|---|---|---|
| Current repo model (tissue 0.89, 20 pools) | 0.823 | – | 0.915 | none |
| Saidman US | 0.741 | 0.745 / 0.737 | 0.852 | none |
| Saidman India | 0.728 | 0.728 / 0.728 | 0.817 | none |
| Saidman India, female share 22.7% | 0.730 | 0.730 / 0.729 | 0.807 | none |
| Team prototype | ≈0.726 (team-grid interpolation of its table) | – | – | – |

- Per-pool spread of the p = 1 gain: US mean 20.2%, SD 7.3%, SE 0.7%; India mean 22.9%, SD 9.1%, SE 0.9% (100 pools) — [EXP/out/exp3_sweep_us_100.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_sweep_us_100.txt), [EXP/out/exp3_sweep_india_100.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_sweep_india_100.txt)
- The female-share 22.7% variant uses NOTTO's 2025 share of living-donor recipients who are women (22.7%), as quoted in the team's plan. This is a crude proxy for the share of swap patients who are women — [docs/original_plan.md sources](../../docs/original_plan.md)

**TISSUE_PASS_CHANCE sensitivity (current uniform model, 20 pools, seeds 0–19)**

Sources: [EXP/out/exp1_t0.70_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t0.70_20.txt), [EXP/out/exp1_t0.80_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t0.80_20.txt), [EXP/out/exp1_t089_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t089_20.txt), [EXP/out/exp1_t0.95_20.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp1_t0.95_20.txt).

| TISSUE_PASS_CHANCE | Arcs | 2-way at p = 1 | 3-way at p = 1 | Gain at p = 1 | Gain at p = 0.8 | p* (exp) | p* (count) | Recourse-aware p* | Runtime (8 processes) |
|---|---|---|---|---|---|---|---|---|---|
| 0.70 | 2,736 | 61.50 | 68.60 | +11.5% | +4.7% | 0.809 | 0.931 | none | 188 s |
| 0.80 | 2,718 | 53.30 | 59.10 | +10.9% | +4.4% | 0.820 | 0.926 | none | 178 s |
| 0.89 (repo) | 2,533 | 43.50 | 48.15 | +10.7% | +4.3% | 0.823 | 0.915 | none | 86 s |
| 0.95 | 2,220 | 36.60 | 39.05 | +6.7% | +2.7% | 0.916 | 0.950 | none | 27 s |

### Inferences
- Why the current model under-states 3-way value: every patient has the same 11% tissue-failure chance. So there are no hard-to-match, highly sensitised patients, and only 11% of blood-compatible pairs enter the pool. The Saidman pool has about 17% high-PRA patients and about 59% O patients. 3-way rings mainly help these hard-to-match patients and fix ABO imbalances, which Saidman et al. also note.
- The calibrated generator is the most persuasive upgrade. It reproduces a published table to within 0.2% at n = 100, and it reproduces the team's own prototype numbers (+21%, p* ≈ 0.73). The headline would read: "In India-calibrated pools, 3-way rings add about 21% at p = 1 and stay above 5% while p > 0.73 (US mix: 0.74)."
- p* barely moves with the India vs US ABO mix (0.728 vs 0.741) or the female share (0.730). It moves a lot with how sensitised the pool is (the PRA mix) and how dense the graph is (Q4). Those are the inputs to flag as uncertain on the limitations slide.
- TISSUE_PASS_CHANCE is not a sensitive knob in the 0.70–0.89 range (p* 0.81–0.82). It only matters near 0.95, where few blood-compatible pairs enter and the 3-way gain shrinks to +6.7%. That gives a cheap robustness slide.

### Gaps
- The pairs-drawn count differs slightly (190.5 vs Saidman's 198 per 100 incompatible pairs). I could not tell from the paper whether they counted draws differently.
- The "unrestricted" cycle-length column and Table 7 (related donors) were not reproduced.
- Indian PRA, spousal-donation and female-patient shares for swap pools were not found. The India runs reuse Saidman's US PRA and spouse parameters with only the ABO mix (and one female-share variant) changed.
- Saidman's crossmatch chances are per patient band, independent across donors. Real sensitisation is antigen-specific, which makes compatibility correlated across donors. This was not modelled.

---

## Q4 (coordinator follow-up). In a sparser graph, what share of 3-cycles have back-arcs, and does recourse-aware valuing still remove the crossover?

### Takeaway
The Saidman generator is not sparser than the repo model: 26.6% (US) and 25.2% (India) density vs 25.6%. 95%/94% of its 3-cycles have a back-arc, and recourse-aware valuing removes the crossover there too. In genuinely sparse pools the back-arc share drops sharply:
- Saidman's heavily sensitised local-patient PRA mix: 20.8% density, 90.4% of 3-cycles with a back-arc.
- Arcs thinned to UK-like 7.3% density: 38.7%.

But in sparse pools the crossover disappears even without recourse. The plain k·p^k 3-way gain is +20.4% at p = 0.5 at 7% density, because there are too few 2-way alternatives.

### Cited Findings

Sources: [EXP/out/exp4_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp4_summary.md), [EXP/exp4_sparse.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/exp4_sparse.py); 50 pools each, US ABO, n = 100; runtimes 14.9 s and 2.2 s.

| Variant | Arc density | 3-cycles per pool | All 3-cycles with ≥1 back-arc | In count plan | In UK plan | 2-way at p = 1 | 3-way at p = 1 (gain) | exp gain at p = 0.8 / 0.5 | p* exp | p* count | Recourse-aware gain at p = 0.5 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Saidman, local-patient PRA mix (47/18/36) | 20.8% | 1,686 | 90.4% | 62.9% | 87.9% | 48.96 | 70.96 (+44.9%) | +23.1% / +6.2% | none | 0.674 | +53.2% |
| Saidman, arcs thinned (keep 27%) | 7.3% | 91 | 38.7% (61/33/6/0) | 29.1% | 61.4% | 22.48 | 38.76 (+72.4%) | +45.6% / +20.4% | none | 0.507 | +46.7% |

- The local-patient PRA mix (47% PRA ≤15%, 18% 16–79%, 36% ≥80%) is Saidman et al.'s own 45-patient dataset. I mapped it onto their three crossmatch bands (5/45/90%) — [Saidman et al. 2006, "Makeup of Patient Data Set"](https://stanford.edu/~alroth/papers/SaidmanRothSonmezUnverDelmonico.Transplantation.2006.pdf)
- The 7% target is the UK NLDKSS mean density, computed from Table 2's averages: 1,881 arcs over 164 vertices — [Manlove & O'Malley](https://eprints.gla.ac.uk/99667/1/99667.pdf)

### Inferences
- p* is mainly a property of graph density, not of failure-awareness alone. Dense simulated pools (both generators, about 25%) give a crossover around 0.73–0.82. Sparse, UK-like pools give none above 0.5, with or without recourse. This is a key limitation and an honest "it depends" for the talk. India's real density is unknown, and the repo model is probably much denser than reality.
- Random thinning is a crude stand-in for real sparsity. Real sparsity comes from correlated, antigen-specific sensitisation. Treat the 7% row as directional only.

### Gaps
- There is no Indian or real-pool arc density data. The UK figure is 2008–2012.
- The Monte Carlo was not repeated on sparse pools.

---

## Q5. Ranked recommendations: which upgrades to adopt, and how (beginner-readable, targeted)

### Takeaway
1. Adopt the Saidman-style generator first. It is a small addition to `pool.py`, gives a published-benchmark match, and moves the headline to +21% / p* ≈ 0.73 for India.
2. Add back-arc-aware ring values as a second scoring column. It is a small addition to `rings.py` plus a column in `sweep.py`, and it shows the UK practice that removes the crossover.
3. Add the night-before simulation as a correctness check and live demo, not as the main sweep. It is too slow with pulp for full re-solve sweeps.
4. Use the TISSUE_PASS_CHANCE loop as a robustness slide.

Each recommendation is an addition, not a rebuild.

### Cited Findings
- Team rules: plain loops, ifs, functions and small classes; one owner per file; names must match INSTRUCTIONS.md — [CLAUDE.md](../../CLAUDE.md), [simple_plan/INSTRUCTIONS.md](../../simple_plan/INSTRUCTIONS.md)
- SimplePlan currently defers "the night-before re-solve simulation" and "India-vs-US charts" — [SimplePlan.md](../../SimplePlan.md)
- All supporting numbers are in Q1–Q4 above.

### Inferences

#### R1 (highest value) — Generator owns `pool.py`: add a realistic, Saidman-style pool maker

- New constants:
  - `US_BLOOD_MIX`
  - `PRA_BANDS = [("low", 0.7019, 0.05), ("medium", 0.20, 0.45), ("high", 0.0981, 0.90)]`
  - `FEMALE_PATIENT_SHARE = 0.409`
  - `SPOUSE_DONOR_SHARE = 0.4897`
  - `HUSBAND_NEGATIVE_FACTOR = 0.75`
- New function `make_realistic_pool(n, seed, blood_mix)`. Keep `make_pool` unchanged, so the checks still pass.
- Give `Family` an extra attribute `crossmatch_fail_chance`. For `make_pool`, use 0.11 so both makers share one class.
- Pseudocode (about 40 lines, plain loops; a working version is [EXP/saidman_pool.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/saidman_pool.py)):
  ```
  families = []
  while len(families) < n:
      pick patient blood, donor blood from blood_mix
      pick PRA band -> fail_chance (0.05 / 0.45 / 0.90)
      female = random < 0.409 ; spouse = random < 0.4897
      own_fail = fail_chance
      if female and spouse: own_fail = 1 - 0.75 * (1 - fail_chance)
      if not can_give(donor, patient) or random < own_fail:
          families.append(Family(..., crossmatch_fail_chance=fail_chance))
  for giver in families: for receiver in families (not same):
      if can_give(giver.donor_blood, receiver.patient_blood) and random >= receiver.crossmatch_fail_chance:
          arrows.add((giver.id, receiver.id))
  ```
- Lead (`main.py`): run the sweep for `make_realistic_pool(100, seed, INDIA_BLOOD_MIX)` and for the US mix.
- Lead (`compare_solvers.py`, optional): a 10-line benchmark printout, "our 2-way 49.9 vs Saidman 49.8; 3-way 59.8 vs 59.8".
- Headline change: +10.7% → +21.3% (India) at p = 1; p* 0.82 → 0.73 (US 0.74); count-plan p* 0.92 → 0.82.
- Runtime: about 0.1 s per ILP solve, similar to now.

#### R2 — Matching owns `rings.py`, Simulation owns `sweep.py`: value 3-rings with their embedded 2-way backup

- `rings.py` (Matching):
  - `count_back_arcs(ring, arrows)`: a ring (a, b, c) counts arrows (b, a), (c, b), (a, c) that exist.
  - `ring_value_with_backup(ring, p, arrows)`: the four formulas from Q1, written as plain if/elif.
  - `plan_value_with_backup(plan, p, arrows)`: the same loop as `plan_value`.
- Lead (`ilp.py`): copy `solve` into a new method `solve_with_backup(rings, p, arrows)`, changing only the score line to `ring_value_with_backup(...)`. Do not add flags or inheritance.
- Simulation (`sweep.py`): in `run_sweep`, add a fourth column `three_with_backup`, then call `find_crossover` on it. Optionally add a fifth column scoring the existing `count_plan` with `plan_value_with_backup`. That needs no new solver and already shows +14% at every p.
- Pseudocode:
  ```
  def ring_value_with_backup(ring, p, arrows):
      if len(ring) == 2: return 2 * p ** 2
      backs = count_back_arcs(ring, arrows)
      full = 3 * p ** 3
      if backs == 0: return full
      if backs == 1: return full + 2 * p**2 * (1 - p**2)
      if backs == 2: return full + 2 * (2*p**2 - 3*p**4 + p**5)
      return full + 2 * (3*p**2 - 6*p**4 + 3*p**5)
  ```
- Headline change: the crossover disappears. The gain rises to +28% (repo) or +40% (India Saidman) at p = 0.5. Present both lines on one chart: "lost if any test fails" vs "UK-style backup".
- Honesty note: the 2-way side gets no backup in this closed form. Cite R3's symmetric result, where the gain is about +13% down to p = 0.7 and the k·p^k p* is about 0.61.

#### R3 — Simulation owns `sweep.py` (night-before simulation); Matching owns `demo.py` (the edge-case demo)

- Simulation: `simulate_night_before(pool, plan, p, n_nights, seed)` returns the average transplants (a) with no recourse and (b) with a re-solve.
- Pseudocode:
  ```
  rng = random.Random(seed); total_a = 0; total_b = 0
  for night in range(n_nights):
      passed = {}
      for arrow in pool.arrows: passed[arrow] = rng.random() < p
      freed = []
      for ring in plan:
          if every arrow of ring passed: total_a += len(ring); total_b += len(ring)
          else: freed += list(ring)
      if freed:
          small_families = [f for f in pool.families if f.id in freed]
          small_arrows = {(i, j) for (i, j) in pool.arrows if i in freed and j in freed and not known-failed}
          rings = find_rings(Pool(small_families, small_arrows), 3)
          for ring in IlpSolver().solve(rings, p):
              if every arrow of ring passed: total_b += len(ring)
  return total_a / n_nights, total_b / n_nights
  ```
- Use it for:
  1. The check slide: (a) equals `plan_value` within about 0.05.
  2. A small table at p = 0.8 and 0.7 on 3–5 pools.
- Matching: `demo_night_before()` in `demo.py`, using `make_pool(10, seed=1)`. Fail arrow (6, 10) on stage and show the backup (4, 10) or the new ring (4, 6, 7).
- Runtime warning: pulp costs about 50–100 ms per re-solve. 100 nights × 1 pool is fine; the full 20-pool × 5-p grid here needed a custom fast solver (about 11 minutes over 3 runs with 10 processes). Do not run it inside `main.py`.
- Headline change: adds "with a night-before re-solve, the 3-way advantage roughly triples at p = 0.8 (4% → 13%)" and a validated, simulation-checked formula.

#### R4 (cheap robustness slide) — Lead owns `main.py`

- Loop `for chance in [0.70, 0.80, 0.89, 0.95]: pool.TISSUE_PASS_CHANCE = chance` (or pass it as an argument if Generator prefers), then rerun the sweep.
- Result: p* 0.81 / 0.82 / 0.82 / 0.92, so the answer is stable unless tissue failures are rare.
- Runtime: about 1.5–3 minutes per value with the repo ILP in a single process (estimate from the 86–188 s runs here with 8 processes on the fast solver; pulp will be slower).

#### Not recommended now

- Using the oracle re-solve (b3) as a result: it assumes knowing every crossmatch in advance.
- Making the UK lexicographic objective the main policy: big-number weights are harder to explain. It is still worth one line: "UK-style plan + backups ≥ +10.7% at every p in our model".

### Gaps
- `check_pool.py` was not inspected for whether adding a `Family` attribute or a new function would trip a check. Generator should run `check_all.py` after the change.
- Recommendation runtimes for pulp-based versions are estimates. They were not run with pulp, because the scratch scripts used direct HiGHS for speed.
