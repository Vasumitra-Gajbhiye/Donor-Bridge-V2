# Make DonorBridge's 0.82 explain itself

DonorBridge already has a correct, reproducible answer. Three separate re-runs of the team's own code recovered **p\* = 0.8226** on the saved 20 pools of 100 families, to every printed digit. So the way to make evaluators say "impressive and smart" is not more features. It is to turn that one number into an answer that is explained, bounded and honest. New measurements show the 3-way gain is **exactly G1·(3p − 2) above p = 2/3 and zero below it**, because every useful 3-way ring swaps out one 2-way swap and brings in one extra family. That yields a one-line formula, **p\* = 2/3 + 5% / (3·G1)**. With 500 pools it gives p\* = 0.822 (95% CI 0.816–0.829).

The same work found that the project's most quotable claim, "picking rings by count loses transplants below p ≈ 0.84", is **an artefact of how the HiGHS solver breaks ties**. HiGHS picked the plan with the most 3-way rings in 81% of tied pools. Under the UK's "fewest 3-cycles" tie rule, the count plan equals the expected-value plan at every p above 2/3. This must be fixed before it goes on any slide.

Modelling choices move p\* far more than sampling noise does. It is 0.76 in hospital-sized pools and 0.88 in a national pool of 200. It is 0.73 in pools calibrated to published sensitisation data. It disappears entirely if a failed 3-way ring may fall back to its embedded 2-way swap, as UK practice allows. Real programmes imply a per-transplant p of about **0.75–0.90**, so the honest verdict is "borderline, and it depends on lab quality, back-ups and national pooling". That is a stronger story than a flat yes.

The recommendations cover three areas:

- **Backend:** eighteen targeted, owner-mapped additions in plain beginner Python. They start with the tie-break fix, an interval on p\*, and experiments on pool size, who is left out, sensitisation and back-ups.
- **Frontend:** first fix today's demo-day risks: a live site that returns 404, dependence on three CDNs, 9.6 MB of uncompressed 3D geometry, and text that fails contrast rules. Then rebuild it as an offline, rubric-shaped "presentable explorable".
- **Talk:** follow the rubric minute by minute. Each owner presents their own criterion. The assumptions register shows measured effects, not guesses, and an `AI_LOG.md` backs up a candid AI section.

## The 0.82 reproduces exactly and collapses to one formula

**How to read the evidence labels.** Every number in this report carries one of four labels:

| Label | Meaning |
|---|---|
| **[M]** | A new measurement made during this research. It comes from running the team's unchanged `pool.py`, `rings.py`, `ilp.py` and `sweep.py` from scratch scripts, which are not in the repo. Some used a faster research engine that calls HiGHS directly. |
| **[T]** | A result the team itself saved. |
| **[L]** | Literature or a primary source. |
| **[D]** | Arithmetic derived from [L]. |

The scratch scripts sit in a temporary session folder that a reboot can wipe: `/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/`. It has three subfolders: `code_algorithms/`, `robustness/` and `recourse_calibration/`. The team should copy that folder somewhere permanent today.

**The headline reproduces exactly.** The saved sweep shows 2-way 43.50 against 3-way 48.15 transplants per pool at p = 1 (+10.69%), +4.28% at p = 0.8, and a crossover of 0.8226 [T] ([results.js](../web/data/results.js)). Three independent re-runs matched every digit [M] ([reproduce.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/reproduce.py); [sweep_timing.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/sweep_timing.py)). The code is also correct. All **51 checks pass in 2.9 s**, and **0 of 8,250 plans broke a rule** (no family used twice, no missing arrow, values add up). Brute force over every subset, the team's `ExactSolver` and the ILP agreed on **1,158 small cases with 0 disagreements** [M] ([code note §1, §4](<../research_notes/Making DonorBridge impressive/code_and_algorithm_upgrades.md>)).

**The curve follows one formula.** Across the 20 saved pools, the expected-value plans used exactly **342 two-way swaps and 93 three-way rings in total at every p from 0.99 down to 0.67**. From p = 0.66 downwards they used 435 swaps and no 3-way rings. The gain is therefore an exact straight line, (684 + 279p)/870 − 1, between p = 2/3 and 1 [M] ([bench_pstar.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_pstar.py)).

The same holds at scale. Across 500 pools, an exact engine checked every value of p at once. **All 498 changes in the best plan happened at exactly p = 2/3.** In 499 of 500 pools, each useful 3-way ring replaced one 2-way swap and added one family [M] ([analysis_a.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_a.md)). That trade pays only when 3p³ > 2p², which is p > 2/3. This is the same "failure rate f < 1/3" boundary that Dickerson, Procaccia and Sandholm derived for failure-aware kidney exchange [L] ([Dickerson et al. 2019](https://par.nsf.gov/servlets/purl/10120603)).

So gain(p) = G1·(3p − 2), and **p\* = 2/3 + 5%/(3·G1)**. With G1 = 10.69% this is exactly 0.8226. The whole research answer is fixed by one measurable number, the 3-way gain at p = 1. Because the gain provably never falls as p rises, p\* is also a textbook binary search, the course's "find the first True" exercise. On the saved pools, a binary search found p\* in (0.82227, 0.82324] in 9 probes [M] ([code note §3](<../research_notes/Making DonorBridge impressive/code_and_algorithm_upgrades.md>)).

**Sampling noise is small; the 5% rule is not.** The 20 saved pools pin p\* only to a bootstrap 95% CI of **[0.793, 0.868]**. With 500 pools, p\* = **0.822 [0.816, 0.829]** [M]. Two notes measured the spread of 20-pool batches:

- 10 batches (seeds 0–199): range 0.792–0.835, SD 0.011.
- 25 batches (seeds 0–499): range 0.792–0.861, SD 0.017.

They agree. Any single 20-pool run can land anywhere from about 0.79 to 0.86, and pooling 200 seeds gives 0.817 in both notes [M] ([robustness note §a](<../research_notes/Making DonorBridge impressive/model_robustness_experiments.md>)).

The threshold moves p\* far more than the noise does. The formula gives 0.760 at a 3% threshold and 0.978 at 10% [M]. At 2% it gives 0.729 [D]. These confirm the 0.73 and 0.98 that the presentation draft had interpolated by hand ([presentation note §8](<../research_notes/Making DonorBridge impressive/presentation_strategy.md>)).

The repo's `find_crossover` draws a straight line between two grid points. That happens to be exact here, but it would be biased if the bracketing grid points straddled 2/3: at a 1% threshold it gives 0.6927 against an exact 0.6976. It also returns 1.0 instead of "never" when even the p = 1 gain is below the threshold [M] ([check_p0999.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/check_p0999.py)).

**The k·pᵏ value is what actually happens on average.** A Monte Carlo ran 1,000 simulated "nights" per pool on the 20 saved pools, failing each arrow with chance 1 − p. Its averages matched the formula in all 25 policy-by-p cells, **within 0.07 transplants** (at most 2.1 standard errors) [M] ([exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md)). "We simulated a thousand nights and our formula held" is a one-sentence correctness slide that any classmate can follow.

## The count-versus-expected surprise is a solver tie-break

The repo's draft talk leads with "picking by count gives −2.5% at p = 0.8 and loses transplants below p ≈ 0.84". That line comes from `count_plan = solver.solve(rings, 1.0)` in `run_sweep`, which lets HiGHS choose freely among plans that tie on the number of transplants ([sweep.py](../kidney_swap/sweep.py)). At p = 1, three 2-way swaps and two 3-way rings are both worth 6, so ties are everywhere. **HiGHS's p = 1 plans used 195 two-way and 191 three-way rings across the 20 pools. The expected-value plans needed only 93 three-way rings for the same 963 transplants** [M] ([bench_pstar.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_pstar.py)).

| 3-way gain over 2-way, 20 saved pools | p = 1.0 | 0.9 | 0.8 | 0.7 | 0.6 | 0.5 |
|---|---|---|---|---|---|---|
| By count, HiGHS's arbitrary tie-break (what `main.py` reports) [T] | 10.69% | 4.10% | −2.48% | −9.07% | −15.66% | −22.24% |
| By count, ties broken toward fewest 3-way rings [M] | 10.69% | 7.48% | 4.28% | 1.07% | −2.14% | −5.34% |
| By count, ties broken toward most 3-way rings [M] | 10.69% | 3.62% | −3.45% | −10.52% | −17.59% | −24.66% |
| By expected value (`three_by_expected`) [T] | 10.69% | 7.48% | 4.28% | 1.07% | 0.00% | 0.00% |

Source: [count_tiebreak.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/count_tiebreak.py) and [results.js](../web/data/results.js).

With 500 pools the picture holds. Count plans tie in **446 of 500 pools**, and HiGHS picked the most-3-way plan in **360 of those (81%)**. The p at which the count plan sinks to the 2-way level depends on the tie rule:

| Tie rule | Count plan equals 2-way-only at |
|---|---|
| Fewest 3-way rings | 0.666 |
| HiGHS's arbitrary choice | 0.820 |
| Most 3-way rings | 0.829 |

These are [M] results from [analysis_d.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_d.md). The "0.84" in the deck drafts is the same crossing on the 20 saved pools (exact 0.838, CI 0.799–0.873), read off the six-point grid.

Do not confuse that crossing with a second number, the count plan's own 5% crossover (0.915). It answers a different question.

The UK met exactly this choice and wrote it down. NHSBT's published hierarchy maximises transplants, then **minimises the number of 3-cycles**. Given two plans of size 9, it prefers three 2-ways plus one 3-way over three 3-ways "because of the additional logistical difficulty" [L] ([Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/)). The Glasgow team computed "an optimal ≤ 3-way exchange that contained the minimum number of 3-cycles" [L] ([Biró, Manlove & Rizzi 2009](https://www.dcs.gla.ac.uk/~pat/jchoco/kidneyExchange/papers/ke.pdf)).

A stricter rule, "never reduce the number of plain 2-way swaps", gives **0.0% gain in this model**: only 1 of 500 pools differs, because every useful 3-way ring breaks a swap [M]. On real UK data, putting plain 2-cycles first would have cost 27 of 246 transplants [L] ([Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/)).

The talk should therefore reframe the surprise rather than drop it. Two lessons survive:

1. **Score rings by expected transplants.**
2. **If you count, the tie rule is policy, and the solver was quietly choosing it for us.**

A count planner that grabs 3-way rings it does not need loses below p ≈ 0.83. One that prefers swaps among ties, as the UK does, matches the failure-aware plan for every p above 2/3 and loses only 2–5 points below it. This version is smarter than the original claim and survives Q&A.

One caveat belongs in the documentation: HiGHS's tie choice depends on solver version and variable order. A `highspy` upgrade could change the repo's current by-count curve. That was not tested.

## Modelling choices move p\* five times more than sampling noise

With 500 pools, p\* is pinned to about ±0.007. The choices in the model move it by 0.05 to 0.15, or remove it altogether. The table gathers every measured variant. Where two notes measured the same setting on different pool counts, both are shown.

| What changes (n = 100 unless stated) | Pools | 3-way gain at p = 1 | p\* (gain < 5%) | Label |
|---|---|---|---|---|
| Baseline: flat tissue chance 0.89 | 500 | 10.7% [10.3, 11.1] | 0.822 [0.816, 0.829] | M |
| One hospital, n = 10 / n = 20 | 1,000 each | 16.5% / 16.5% | 0.761 / 0.765 | M |
| n = 50 | 500 | 13.9% | 0.787 | M |
| Regional or national pool, n = 200 | 120 | 7.9% | 0.877 [0.861, 0.894] | M |
| n = 400 | **5 only** | 6.3% | 0.931 [0.869, 0.992] | M |
| Sparser arrows only (arrow chance 0.70 / 0.50) | 100 each | 13.6% / 19.1% | 0.788 / 0.736 | M |
| Single tissue constant 0.70, which also changes who enters | 107 / 20 | 12.3% / 11.5% | 0.800 / 0.809 | M (two notes) |
| Single tissue constant 0.95 | 20 | 6.7% | 0.916 | M |
| Saidman-calibrated sensitisation, India blood mix | 500 at p = 1 / 100 for sweep | 21.3% / 22.0% | 0.728 | M |
| Saidman-calibrated, US blood mix | 500 / 100 | 20.0% / 19.6% | 0.741 | M |
| Quick sensitisation run, India mix, no spousal rule | 20 | 25.9% | ≈ 0.72 | M (no saved script) |
| Team's October prototype | 20 | 21.2% | ≈ 0.726 | T |
| Saidman pools thinned to UK-like 7.3% arrow density | 50 | 72.4% | none above 0.5 | M |
| Threshold 3% or 10% instead of 5% | formula | — | 0.760 / 0.978 | M |
| Failed 3-way ring falls back to its embedded swap (3-way side only) | 20 | 10.7% | none; gain rises to +28% at p = 0.5 | M |
| Both sides re-matched the night before (symmetric) | 20 × 100 nights | 10.7% | ≈ 0.61 (k·pᵏ plan); none for UK-style plan | M |

Sources: [analysis_b.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_b.md), [tissue_tables.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/tissue_tables.md), [exp3_sweep_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_sweep_summary.md), [exp4_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp4_summary.md), [exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md), [science note §3](<../research_notes/Making DonorBridge impressive/kidney_exchange_science.md>).

### Bigger pools shrink the 3-way gain, but pooling beats 3-way rings

The relative gain from 3-way rings falls as pools grow: 16.5% at 10–20 families, 10.7% at 100 and 7.9% at 200 [M]. That matches Roth, Sönmez and Ünver's simulations, where the gain was +27%, +25% and +20% at 25, 50 and 100 pairs [L] ([RSU, NBER w11402](https://www.nber.org/system/files/working_papers/w11402/w11402.pdf)).

The policy lesson is about pooling. **A national pool using 2-way swaps only gives 45.6 transplants per 100 families at n = 200. Hospital pools that do allow 3-way rings give 33.0 (n = 10), 40.2 (n = 20) and 44.2 (n = 50).** The national pool still wins at p = 0.8: 29.2 against 19.4–26.2 [M] ([national_vs_local.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/national_vs_local.py)).

This lands on live Indian policy. NOTTO launched the e-Pratyaropan portal on 3 August 2026. Its director says swap donors are today "often matched within individual hospitals" and that the portal "will enable national matching of swap donors" [L] ([ThePrint, 13 Aug 2026](https://theprint.in/health/800-medical-colleges-capable-of-retrieving-organs-but-just-200-do-how-notto-aims-to-revamp-transplants/3013925/)). One frontend note proposed a pool-size slider on which "3-way gain grows with pool size". **That direction is wrong.** The relative gain shrinks as pools grow, while transplants per 100 families rise.

### Sensitisation and sparse graphs make 3-way rings worth more

The repo gives every patient the same 0.89 tissue chance. So there are no highly sensitised patients, and **24.7% of all possible arrows exist** [M]. Real UK pools are much sparser: about 10% according to Delorme et al. [L] ([Delorme et al. 2022](https://eprints.gla.ac.uk/263124/)), and **7.1% on average** across the 18 runs in Manlove and O'Malley's Table 1 [D] ([Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/1/99667.pdf)).

The single constant `TISSUE_PASS_CHANCE` also does two jobs. It decides both who enters the pool and which arrows exist ([pool.py](../kidney_swap/pool.py)). Lowering it floods the pool with O donors (8.0 → 25.7 per pool at 0.5) and inflates 2-way transplants from 42.3 to 68.4. That is a confound. It explains why one note found p\* "insensitive between 0.70 and 0.89" (0.809–0.823): the claim holds only for that coupled knob [M].

Changing only the arrow chance is the clean test, and there sparsity clearly matters: p\* falls to 0.788 (arrow chance 0.7) and 0.736 (0.5) [M].

A Saidman-style generator was built in about 100 lines. It gives each patient a sensitisation (PRA) band with a 5%, 45% or 90% positive-crossmatch chance, plus a spousal rule. It **reproduced Saidman et al.'s Table 6 almost exactly** [M] ([exp3_calib_500.txt](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp3_calib_500.txt)) against the published figures [L] ([Saidman et al. 2006](https://stanford.edu/~alroth/papers/SaidmanRothSonmezUnverDelmonico.Transplantation.2006.pdf)):

| 100 pairs, 500 pools | Our generator [M] | Saidman Table 6 [L] |
|---|---|---|
| 2-way only | 49.89 | 49.77 |
| 2-way and 3-way | 59.84 | 59.78 |

With India's blood-group mix it gives +21.3% at p = 1 and p\* = 0.728. That matches the team's own October prototype (+21.2%, p\* ≈ 0.726) [T] ([original_plan.md](../docs/original_plan.md)).

At UK-like 7% density, the gain becomes +72% and no crossover exists above p = 0.5. That came from randomly thinning arrows, so treat it as directional only [M].

### Back-ups change the answer most, but are the least certain

A 3-way ring A→B→C→A "contains a back-arc" if, say, B→A also exists. That gives an embedded 2-way swap which "might still be able to proceed" if the third pair drops out [L] ([Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/1/99667.pdf)). Enumerating every arc outcome gives the expected transplants **E(1) = 3p³ + 2p²(1 − p²)** for one back-arc. At p = 0.8 that is 1.997, against 1.536 with no back-up [M] ([exp1b_formulas.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/exp1b_formulas.py)).

The two notes disagree only for three back-arcs. At p = 0.9, "embedded swap only" gives 2.717 and "also allow the reverse 3-cycle" gives 2.916. That is why their recourse-aware gains on the same 20 pools differ slightly: +18.8% against +19.5% at p = 0.8.

In this dense model, **96% of 3-cycles have at least one back-arc**. Valuing them this way makes the 3-way gain grow as p falls, reaching +28% at p = 0.5, so the crossover vanishes [M].

That closed form flatters 3-way rings in two ways:

- It gives the 2-way side no back-up.
- It treats the back-arc's crossmatch as a fresh, independent test, even though it involves the same patient's antibodies.

The fair, symmetric Monte Carlo re-matches failed families on both sides. There, the 3-way gain is about **+13% at p = 0.8–0.9**. The k·pᵏ planner's p\* falls to about 0.61, and a UK-style planner never drops below +9% [M] ([exp2_repo_summary.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/out/exp2_repo_summary.md)). The literature gives a smaller effect on vertex failures: internal recourse adds about +10%, and subset recourse about +22%, at p = 0.8 [L] ([Smeulders et al. 2022](https://www.win.tue.nl/~fspieksma/papers/IJoC2022paper.pdf)).

For India the caveat is sharper. Centres crossmatch before allocation, and reported donor renege is 0%. The measured friction is legal permission, a median of 3 months from allocation to transplant [L] ([Kute et al. 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12152598/)). Delays like that hit a whole ring at once, and back-arcs do not hedge them. So present back-ups as "what the UK's rule buys", not as the headline.

### Real programmes sit right at the threshold

In the UK, 58% of identified transplants proceeded in 2008–2012, and 70% in 2020–2024 [L] ([Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/); [NHSBT 2023/24](https://nhsbtdbe.blob.core.windows.net/umbraco-assets-corp/34297/nhsbt-living-donor-kidney-transplantation-report-2324.pdf)). In Canada, 63% of proposed exchanges were completed [L] ([CBS KPD report](https://profedu.blood.ca/sites/default/files/kpd-eng_2018.pdf)). Reading those back per transplant gives two estimates [D]:

| UK 2008–2012 | Proceeded | Implied per-transplant p |
|---|---|---|
| 2-way swaps | 42 of 56 | ≈ 0.87 |
| 3-way rings | 30 of 65 | ≈ 0.77 |

That suggests a **realistic band of about 0.75–0.90** for a mature national programme. US exchanges full of hard-to-match patients convert only 7–22%, which implies p ≈ 0.3–0.5 [L] ([Dickerson et al. 2019](https://par.nsf.gov/servlets/purl/10120603); [Fumo et al. 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC5551043)). No Indian rate has been published. **The baseline p\* of 0.82 sits inside the realistic band**, which is exactly why the answer should be conditional.

### O patients are left out under every policy

Per pool of 100, the model has **51.4 O patients but only 8.0 O donors**, so at least 43.4 O patients stay unmatched under any algorithm or ring length. Patients with blood group O and non-O donors make up 76% of the unmatched under 2-way and 82% under 3-way. 3-way rings add about one O patient per pool [M] ([analysis_c.md](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out/analysis_c.md)).

This matches Roth, Sönmez and Ünver. They write that those who cannot benefit are "primarily O blood type patients with A or B donors" [L] ([RSU](https://www.nber.org/system/files/working_papers/w11402/w11402.pdf)). It also matches India, where O patients are 11.6% of swap recipients against about 37% of the population [L] ([Kute et al. 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12152598/); [Agrawal et al. 2014](https://pmc.ncbi.nlm.nih.gov/articles/PMC4140055/)).

One caveat for the slide: the simulated pool is 51% O patients, while the only Indian registry figure found is 39% (IKDRC, 2015) [D] ([india note §4](<../research_notes/Making DonorBridge impressive/india_policy_context.md>)).

### Longer rings and repeated rounds barely change the answer

Two remaining assumptions were also tested:

- **4-way rings.** Allowing them adds at most **+1.1%** (50 families, p = 1, 20 pools) and nothing at p ≤ 0.7, while the number of candidate rings grows 6 to 21 times [M] ([four_way_gain.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/four_way_gain.py)). That backs the cap of 3 with data.
- **Repeated monthly rounds.** A 36-month simulation (10 seeds, no drop-outs) found 3-way rings adding **+5.2% at p = 0.9 and +5.1% at p = 0.8** when matching monthly, against +4.1% and +3.2% quarterly. Monthly matching cut the mean wait by 1.2–1.8 months [M] ([bench_dynamic.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_dynamic.py)).

### The recommended answer

The answer the team can defend, built from all of the above:

> "Yes, allow 3-way rings, but choose them by expected transplants (or count with the UK's fewest-3-way tie rule), crossmatch the back-up arc, and pool nationally first. Without back-ups they clear our 5% bar only while p > 0.82 in a dense 100-family pool (0.73 in sensitisation-calibrated pools; 0.88 in a national pool of 200). Real programmes achieve p of 0.75–0.90, so this is genuinely borderline. India should measure p on e-Pratyaropan before fixing a rule."

## Eighteen targeted backend upgrades, ranked and owned

Every upgrade below is an addition. All existing names stay exactly as in [INSTRUCTIONS.md](../simple_plan/INSTRUCTIONS.md) (`make_pool`, `find_rings`, `GreedySolver.solve`, `ExactSolver.best_from`, `IlpSolver.solve`, `run_sweep`, `find_crossover`, and so on), and nothing in `simple_plan/checks/` is touched. Each new file gets one owner.

Five style rules keep every line beginner-readable:

- Write plain loops instead of comprehensions and frozensets.
- Add a separate method (`solve_by_count`, `solve_with_backup`) instead of a flag argument, matching the "no flags, repeated code is fine" rule in [SimplePlan.md](../SimplePlan.md).
- For the search animation, use a small `RecordingExactSolver` class that appends nodes to a list, not `sys.settrace`, which no team member could explain.
- Keep the research engine's parametric `highspy` search out of the repo entirely, because the closed-form formula gives the same insight in two lines.
- Add no dependencies. `networkx` and `highspy` are already in [pyproject.toml](../pyproject.toml). Any new Python package needs `uv add` and the Lead's approval.

Two check traps are worth knowing before coding:

- `check_exact` asserts that the worked-example plan at p = 1 is exactly `{(1, 4), (2, 5, 3)}`. Sorting the rings is safe because that optimum is unique, but rerun the check anyway ([helpers.py](../simple_plan/checks/helpers.py)).
- `check_pool` builds `Family(7, "A", "B")` with three arguments. Any new `Family` attribute must therefore have a default value ([check_pool.py](../simple_plan/checks/check_pool.py)).

| # | Upgrade | Owner → file | New names (existing unchanged) | Measured payoff | Course hook |
|---|---|---|---|---|---|
| **A1** | Count plan with a stated tie rule, and report the band | Lead → `ilp.py`; Simulation → `sweep.py` | `IlpSolver.solve_by_count(rings, prefer)`; rows `three_by_count_two_way_ties`, `three_by_count_three_way_ties` | At p = 0.8, the by-count gain moves from −2.48% to +4.28% or −3.45% depending on ties [M] | Greedy criteria and ties |
| **A2** | p\* with an interval, the formula, and binary search | Simulation → `sweep.py`; Lead → `main.py` | `gain_at(pools, p, solver)`, `find_crossover_by_binary_search(...)`, `crossover_from_gain_at_one(gain, threshold)`; a loop over 10 seed batches in `main` | 9 probes; batch range 0.79–0.86 [M] | Binary search ("first True") |
| **A3** | Guards | Simulation, Lead, Heuristics | `ValueError` on `run_sweep([])`; require `pulp.LpStatus[...] == "Optimal"` in `ilp.py`; a clear "use IlpSolver" error past 900 rings in `exact.py`; a p-order check and a "never" return in `find_crossover` | `ZeroDivisionError` today; `RecursionError` at 5,349 rings [M] | Edge cases (empty, one item) |
| **A4** | Solve the 2-way plan once per pool | Simulation → `sweep.py` | none | 260 → 160 ILP solves; 30.6 → 22.2 s; identical rows [M] | "Avoid repeated work" |
| **A5** | Run metadata | Lead → `main.py` | `results/run_metadata.json` (seeds, n, p values, git commit, versions, runtime) | Makes "reproduce our numbers" a one-command claim | Reproducibility |
| **B1** | Pool-size table, hospital versus national | Lead → `main.py` | `pool_size_table(sizes, pools_per_size)` | p\* 0.76 → 0.88 [M] | Handling data |
| **B2** | Who is left out, and the O-donor bound | Matching → `rings.py`; Generator → `pool.py` | `families_left_out(pool, plan)`, `count_blood_pair_types(families)`, `o_donor_shortfall(pool)` | 43.4 of 51.4 O patients can never be matched [M] | Dicts and counting |
| **B3** | Split the tissue constant; arrow-density sensitivity | Generator → `pool.py`; Lead → `main.py` | `OWN_PAIR_TISSUE_PASS_CHANCE`; `make_pool(n, seed, arrow_pass_chance=TISSUE_PASS_CHANCE)`; `tissue_sensitivity_table` | p\* 0.822 → 0.788 → 0.736 [M] | Parameters and defaults |
| **B4** | Saidman-calibrated generator and benchmark | Generator → `pool.py`; Lead → `compare_solvers.py` | `make_realistic_pool(n, seed, blood_mix)`, `PRA_BANDS`, `US_BLOOD_MIX`; `Family.crossmatch_fail_chance` (default 0.11) | 49.89 vs 49.77; 59.84 vs 59.78 [M vs L] | Validation against a benchmark |
| **B5** | Back-up (back-arc) value as an extra column | Matching → `rings.py`; Lead → `ilp.py`; Simulation → `sweep.py` | `count_back_arcs`, `ring_value_with_backup`, `plan_value_with_backup`; `IlpSolver.solve_with_backup(rings, p, arrows)`; row `three_with_backup` | The crossover disappears (closed form) [M] | Probability via if/elif |
| **B6** | Night-before simulation and on-stage demo | Simulation → `sweep.py`; Matching → `demo.py` | `simulate_night_before(pool, plan, p, n_nights, seed)`; `demo_night_before()` | Monte Carlo within 0.07 of k·pᵏ [M] | Simulation, `random.Random(seed)` |
| **C1** | "Big-O meets reality" timing chart | Lead → new `timing.py` | `time_solver`, `timing_table`, `save_timing_chart` | Greedy 0.4 ms and ILP 136 ms at 100 families; Exact over 60 s at 40 [M] | Efficiency; "a chart shows what a table hides" |
| **C2** | `exact.py`: a set for `used`, and sort rings first | Heuristics → `exact.py` | none | n = 25, seed 0: 2.10 s → 0.46 s [M] | Hashing, sorting |
| **C3** | A third referee and a plan checker | Lead → `compare_solvers.py` | `brute_force_best_value(rings, p)`, `plan_problems(plan, pool, rings, p)`; raise `compare` to n = 20; networkx matching checks the 2-way line | 1,158 cases and 200/200 pools, 0 disagreements [M] | Brute force first |
| **C4** | Greedy by value per clash | Heuristics → `greedy.py` | new class `RatioGreedySolver` (keep `GreedySolver` as is) | Mean gap 15.8% → 2.3% (n = 100, p = 0.8) [M] | Knapsack value/weight ratio |
| **C5** | Search-tree recorder | Heuristics → new `search_tree.py` | `SearchTreeNode`, `RecordingExactSolver`, `print_tree(node, depth)` | 27 calls instead of a 255-node full tree on the 6-family example [M] | Trees, DFS pre-order |
| **C6** | Depth-first ring finder up to length L | Matching → `rings.py` | `find_rings_up_to(pool, max_len)` | 4-way adds ≤ 1.1% [M] | Recursion, DFS |
| **C7** | Monthly rounds with a waiting queue | Simulation → new `rounds.py` | `simulate_months(months, arrivals_per_month, match_every, max_len, p, seed)` | +5.1% monthly; waits −1.2 to −1.8 months [M] | Queue, `deque` |

Payoff sources: [code note §1–4](<../research_notes/Making DonorBridge impressive/code_and_algorithm_upgrades.md>), [robustness note §f](<../research_notes/Making DonorBridge impressive/model_robustness_experiments.md>), [recourse note Q5](<../research_notes/Making DonorBridge impressive/recourse_and_calibration_experiments.md>).

### Tier A keeps the headline true

Tier A comes first because it protects the headline itself. A1 is the single highest-value change. The clearest version scores each ring as `len(ring) * 1000`, plus 1 for the preferred ring type. A one-line shortcut also works: `solver.solve(rings, 0.999)` gave exactly the fewest-3-way count plan in 60 of 60 pools [M]. But the explicit method is easier to explain. A2 turns "0.82" into "0.822, between 0.816 and 0.829", with a two-line formula underneath. Simulation should print the formula next to `find_crossover` as a cross-check.

A minimal sketch in the team's style (a hint, not the owners' finished code):

```python
# sweep.py (Simulation)
def crossover_from_gain_at_one(gain_at_one_percent, threshold=5.0):
    """Each useful 3-way ring swaps one 2-way swap for one ring with one extra family,
    so the gain is gain_at_one * (3p - 2). It hits the threshold at p = 2/3 + threshold / (3 * gain_at_one)."""
    if gain_at_one_percent <= threshold:
        return None          # 3-way never clears the bar, even when every test passes
    return 2 / 3 + threshold / (3 * gain_at_one_percent)
```

### Tier B gives the talk its depth

Tier B is the research layer, and B1–B3 are cheap: each needs only two ILP solves per pool at p = 1, because the formula supplies the rest of the curve. B4 is the most persuasive validity upgrade, since it reproduces a published table within 0.2%. B5 and B6 should run as extra columns and a demo, not as the main sweep. A full night-before sweep through pulp costs about 50–100 ms per re-solve, which is too slow for `main.py` [M].

### Tier C showcases the course content

Tier C maps onto the course topics. C1 also turns a defect into a teaching moment. `ExactSolver` recurses once per ring, so it raises `RecursionError` on any pool with more than about 1,000 rings, roughly 70 families and up. A 100-family pool has about 5,000 rings, and its node count explodes on the way: 13 nodes at n = 10, 6,444 at n = 20, and about 1.56 million at n = 30 [M] ([bench_scaling.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/bench_scaling.py)). The ILP slows too, from 0.14 s at 100 families to 25–52 s at 200. "A good library pushes the wall back; it does not remove it."

C4 is also worth its own slide. Greedy is never optimal at 100 families when p ≥ 0.7: its mean gap is 9–19% and its worst 20–32%. Dividing each ring's value by one plus the number of rings it blocks, the course's knapsack value-to-weight idea, closes most of that gap [M].

Two small documentation fixes belong here too:

- The `ExactSolver` docstring says "about 15 families". Measured, it is fine up to 25, unreliable at 30, and fails at 40.
- `main.py` says the sweep takes "about a minute". The saved run took 140 s, and reproductions on an Apple M5 Pro took about 30 s.

### What not to do

Several tempting changes are not worth it:

- Copying the research engine into the repo.
- Rewriting `best_from` as family-by-family branching. It is up to 35 times faster, but it is a rewrite, not a targeted change.
- Making memoisation the default. It hit `RecursionError` at 40 families.
- Using the "oracle" re-solve, which assumes every crossmatch is known in advance.
- Making the UK's big-number lexicographic weights the main policy.

## Rebuild the frontend as the talk itself

### Keep the strong core

The current app has a real core worth keeping:

- An answer-first hero ("Only while p > 0.82").
- One red accent on near-black.
- A k·pᵏ risk slider.
- Greedy against Exact on the 6-family example.
- A Proof view.
- A JavaScript port that matched Python on **140 pools with 0 mismatches** in families, arrows, rings, greedy plans and exact values [M] ([js_crosscheck.js](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/js_crosscheck.js)).

### Fix the demo-day risks first

The risks are concrete ([frontend note §1](<../research_notes/Making DonorBridge impressive/frontend_redesign.md>)):

- **The public Pages URL returned 404 on 2 December 2026.** The five latest UI commits are on `simple/ui`, and the Pages workflow deploys only from `main` ([pages.yml](../.github/workflows/pages.yml)).
- The site loads Google Fonts and three.js r147 from CDNs. It is pinned to r147 because the `examples/js` folder it uses was removed in r148 [L] ([three.js forum](https://discourse.threejs.org/t/the-examples-js-directory-will-be-removed-with-r148/45349)).
- The two kidney models are **9.6 MB of uncompressed geometry** (8,078,492 + 1,547,360 bytes).
- Label text is 38% white (3.2:1 contrast) and the credits are 16% white (1.4:1). WCAG asks for 4.5:1 [L] ([W3C 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html)).
- The Lab clips its p slider at 1385×662.
- At the slider's 24-family maximum, the 500 ms browser exact search stayed "unproven" in 17 of 400 runs and once returned a non-optimal plan [M] ([lab_check.js](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/lab_check.js)).
- The structure is a product site (Home, Demo, Lab, Sweep, Proof), not the argument the rubric grades. It has no Assumptions, Decomposition, edge-case or AI chapter.

### Rebuild it as a presentable explorable

Because time is not a constraint, rebuild it as a **presentable explorable**. That means seven chapters that are literally the rubric, stepped with a clicker during the talk and scrollable as the submitted version. The design borrows four proven ideas:

- Nicky Case's "concrete first, then BUT/THEREFORE twists, then a sandbox" ([how I make an explorable](https://blog.ncase.me/how-i-make-an-explorable-explanation/)).
- Bret Victor's reactive document, where the reader drags p inside the sentence and every view updates ([Explorable Explanations](https://worrydream.com/ExplorableExplanations/)).
- Distill's evidence that prediction prompts aid recall and that step layouts beat vertical scrolling for comprehension ([Distill 2020](https://distill.pub/2020/communicating-with-interactive-articles/)).
- The Glasgow kidney exchange game, whose intro has no interaction and never mentions crossmatch failure ([Glasgow game](https://www.dcs.gla.ac.uk/research/algorithms/IP-MATCH/kidney_exchange_game)). That gap is DonorBridge's unique angle.

| Chapter (rubric item) | Signature interaction | Data it needs from Python |
|---|---|---|
| 0 Cold open | The glass kidney "dissolves" into six families; an answer chip shows the conditional verdict | none |
| 1 Problem | **Play the matcher.** You build a plan, then Greedy gets 3, Exact gets 5, and at p = 0.6 the 3-way plan scores worse (1.37 against 1.44) | worked example ([INSTRUCTIONS.md](../simple_plan/INSTRUCTIONS.md)) |
| 2 Assumptions | Cards that flip to show the **measured** effect of relaxing each assumption | B1–B5 tables |
| 3 Decomposition | A clickable 5-step flowchart; each node opens its pseudocode beside its Python file, with commit dates | git log |
| 4 Algorithm | **Watch the search.** The take/skip tree grows on the family board and the pruned branches grey out; plus a Big-O chart and the three referees | C1, C3, C5 exports |
| 5 Demo | Normal 1 and 2, then the edge case: **Night-before failure** (tap an arrow, the ring breaks, re-solve) and **1,000 futures** raining into a histogram | B6, seeded RNG |
| 6 Answer | **Predict p\*** before the curve draws in; then the formula slider, tie-rule band, back-up toggle, pool-size slider and real-world p band (0.75–0.90) | A1, A2, B1, B5 |
| 7 AI use, limits and sandbox | The Lab, fixed; O-patient unit view; limits | B2 |

Three changes driven by the new results matter most:

- The answer chip must become conditional rather than "p > 0.82".
- The count line must be drawn as a band labelled by tie rule.
- The pool-size slider must show relative gain falling as pools grow.

### Visual language

The visual language should keep the red accent but make every colour mean one thing everywhere:

- White outline: a family.
- Faint grey: a possible donation.
- Solid white: a chosen ring.
- A red pulse travelling along an arrow: a transplant happening.
- Amber: a test pending.
- A dashed crack: a failed test.

Graphs should sit flat and stay fixed rather than rotate in pseudo-3D. Stage text should be at least 24 px at 1080p, and text contrast at least 4.5:1. The 3D kidney should appear only once.

### Stack and data pipeline

Recommended stack: **Vite + Svelte 5 + GSAP + small d3 modules (scale, shape, force) rendering SVG, with three.js installed from npm as ES modules**. Svelte's "when p changes, everything using p updates" is Bret Victor's reactive document expressed in code, and is the easiest framework model to explain. One component per interaction mirrors the repo's one-owner-per-file rule.

Two licence notes:

- GSAP has been free for all uses, including former Club plugins, since 30 April 2025 under Webflow's proprietary licence [L] ([GSAP licence](https://gsap.com/community/standard-license/)). Motion is the MIT-licensed fallback [L] ([motion.dev](https://motion.dev/)).
- Skip Theatre.js, whose last release (v0.7.0) dates from August 2023 [L] ([Theatre.js releases](https://www.theatrejs.com/docs/0.5/releases)).

On the Python side:

- Keep `kidney.js` for instant interaction, and turn the parity test into a CI step that compares it with Python on fixed seeds.
- Export JSON from Python with a fine p grid, per-pool values for bands, tie-rule rows, back-up columns, the pool-size and left-out tables, and the `RecordingExactSolver` tree.
- Treat **Pyodide** as an optional "run our real Python" sandbox only. The team's unchanged `pool.py`, `rings.py`, `greedy.py` and `exact.py` matched CPython on all 140 pools under it. The cost is about 13 MB of download, and a 100-family ILP takes 9.5 s [M] ([pyodide_test.mjs](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/pyodide_test.mjs)).
- Do not add a FastAPI backend. GitHub Pages is static-only [L] ([GitHub Docs](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages)), and a live server is one more thing to fail mid-talk.

### Presenter mode, offline use and accessibility

The presenter mode should follow reveal.js's speaker view: notes, a next-beat preview and a pacing timer in a second window [L] ([reveal.js speaker view](https://revealjs.com/speaker-view)). Sync the two windows with `BroadcastChannel`. Add keys for next, back, chapter jump, blank screen, "safe mode" (no WebGL) and "play the recorded video".

Everything must run offline:

- Bundle every asset, with no third-party requests.
- Add a service worker.
- Compress the models with meshopt and quantisation, keeping the node names `Object_9/11/12/13` that the code looks up [L] ([glTF-Transform CLI](https://gltf-transform.dev/cli)).
- Present from a local build.
- Rehearse at 1280×720 and 1366×768.

For accessibility, meet WCAG 2.2 AA [L] ([W3C, new in 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/)):

- Every drag needs a click or keyboard alternative.
- Click targets must be at least 24 px.
- Each visual stage gets an `aria-live` sentence describing it.
- Reduced-motion mode shows end states instead of animations.

### Model licences

The glass shell is CC BY-NC 4.0, and NC's meaning is contested [L] ([CC wiki](https://wiki.creativecommons.org/NonCommercial_interpretation)). Every Human Reference Atlas object is CC BY 4.0 [L] ([HRA library](https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html)). So either replace the shell with HRA geometry or a self-made low-poly kidney, or keep it with readable credits. Exclude it from any future MIT licence on the repo.

### Frontend priorities in order

| Priority | Action | Evidence |
|---|---|---|
| P0 | Make the public URL work, and present from `localhost` | 404 on 2 Dec 2026 |
| P0 | Bundle everything; add a service worker; compress or replace the models | 3 CDNs; 9.6 MB geometry |
| P0 | Raise contrast to ≥ 4.5:1; make credits readable | 3.2:1 and 1.4:1 tokens |
| P0 | Lab: show "best found, not proven"; cap at 20 families (every case proven within 47 ms); fix clipping | 17/400 unproven at 24 families |
| P0 | CI parity check between JS and Python, kept in `web/`, not `simple_plan/checks/` | 0 mismatches on 140 pools today |
| P1 | Seven-chapter rebuild with presenter mode and five signature interactions | Rubric fit; Distill evidence |
| P1 | New views fed by the backend exports A1–B6 | Conditional answer |
| P2 | Pyodide sandbox; QR audience prediction (Supabase Realtime, free tier: 200 concurrent connections); daylight theme | Optional; must degrade gracefully without network ([Supabase quotas](https://supabase.com/docs/guides/realtime/quotas)) |

## Map every minute to the rubric

The rubric asks the talk to explain six things:

1. The problem in your own words.
2. Your assumptions.
3. Your decomposition, "done before you started coding".
4. Your algorithm choice and why.
5. A demo on "at least 2 normal cases and 1 edge case".
6. Your AI use.

It also warns that "stating your assumptions clearly is part of what you're being evaluated on". Full code and documentation are submitted after the talk ([ATP-PresentationRequirements.pdf](../ATP-PresentationRequirements.pdf)).

Make every item visibly tickable. Put a 1–6 tracker in the corner of each slide, have each owner present the criterion that matches their own file, and script the hand-overs, which group-presentation guides call the most-rehearsed part [L] ([Monash](https://www.monash.edu/student-academic-success/present-confidently/develop-an-oral-presentation/long-presentations-and-group-presentations); [Hamilton College](https://hamilton.edu/academics/centers/oralcommunication/guides/presenting-in-a-group)). Open with a promise and close by keeping it, as Patrick Winston teaches [L] ([MIT on Winston](https://alum.mit.edu/node/2231)).

### Run sheet

| Time | Speaker | Rubric item | Content |
|---|---|---|---|
| 0:00–0:30 | Lead | Hook and promise | The Delhi four-way swap. In April 2026 a Health Ministry committee said more than two pairs "will require amendment" of the law. On 26 May the High Court said that reading "borders on absurdity". On 13 July, eight operations followed. Promise: "one number tells you whether 3-way swaps are worth allowing." |
| 0:30–1:15 | Lead | 1 Problem | Swap, then ring, then risk. Input: families and p. Output: rings, no family twice. Measure: expected transplants. Why now: 92% of India's exchanges are 2-way. |
| 1:15–2:00 | Generator | 2 Assumptions | The register below, with **measured** effects |
| 2:00–2:45 | Matching | 3 Decomposition | Course routine strip; 5-step flowchart; pseudocode; receipts |
| 2:45–4:00 | Heuristics | 4 Algorithm | Brute force, then greedy, then exact, then ILP; Big-O chart; the `RecursionError` lesson; three referees agree; NP-hard with 3-rings |
| 4:00–6:30 | Matching drives, Simulation narrates | 5 Demo | Normal 1, Normal 2, Edge (below) |
| 6:30–7:45 | Simulation | Result | Predict p\*, then reveal it; the formula; 0.822 [0.816, 0.829]; the tie-rule twist; "what moves p\*" |
| 7:45–8:30 | Generator or Heuristics (not the Lead) | 6 AI | Three-column slide and one true "AI was wrong" story |
| 8:30–9:10 | Lead | Close | The conditional answer; pool nationally first; measure p; clinicians decide; promise kept |

Sources for the hook: [Delhi HC](https://delhihighcourt.nic.in/app/showFileJudgment/59626052026CW74732026_123111.pdf); [Medical Dialogues, 18 Aug 2026](https://health.medicaldialogues.in/health/north-indias-first-four-way-kidney-swap-transplant-gives-four-patients-new-hope-177347); [Kute et al. 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12152598/).

### Assumptions register with measured effects

Criterion 2 is where the new experiments pay off most, because each row can now show a measured effect instead of a guessed direction.

| Assumption | Why we made it | Measured effect of relaxing it |
|---|---|---|
| Rings of at most 3 families | All surgeries run at once; the UK and UNOS cap at 3 [L] | 4-way adds ≤ 1.1% at p = 1 and 0 at p ≤ 0.7 [M] |
| One flat tissue chance (0.89), no sensitisation | Simplest rule under which 3-rings can form | Sensitisation calibrated to Saidman: p\* 0.82 → 0.73; sparser arrows: 0.74–0.79 [M] |
| One pool of 100 families | IKDRC registered 158 pairs in 2015 [L] | 10 families: 0.76; 200 families: 0.88 [M] |
| A failed ring loses all three; no back-up | Conservative | Back-arc fallback removes the crossover; symmetric re-solve gives ≈ 0.61 [M] |
| Same, independent p for every test | One number answers the policy question | Not measured; failure-aware gains grow with variance [L]; Indian legal delays are likely correlated within a ring [L] |
| One batch match | Simplicity | Monthly rounds: 3-way adds +5.1–5.2% [M] |
| No altruist chains | Indian practice has none [L] | Not modelled; chains give 59–64% of UK and Canadian exchange transplants [L] |
| 5% threshold | Extra logistics need a margin | 3% → 0.76; 10% → 0.98 [M] |
| Everyone weighted equally | Fairness deferred | 43 of 51 O patients are unmatchable under any algorithm [M] |

Pages for the [L] rows: [Biró et al. EJOR 2021](https://repub.eur.nl/pub/119804/REPUB_119804-OA.pdf), [NHSBT](https://nhsbtdbe.blob.core.windows.net/umbraco-assets-corp/34297/nhsbt-living-donor-kidney-transplantation-report-2324.pdf), [Dickerson et al.](https://par.nsf.gov/servlets/purl/10120603), [Kute et al. 2025](https://pmc.ncbi.nlm.nih.gov/articles/PMC12152598/).

### Decomposition receipts

Git shows the plan, the per-file pseudocode, the hand-solved 6-family example and every check script committed at **21:10:16–21:10:19 on 22 November**. The first solver code followed at **22:01:47**, 51 minutes later, and teammates' files arrived through role-named pull requests on 25–27 November. "We wrote the answers before the code: every check encodes the hand-solved example" is a stronger claim than "plan-first".

Be ready for the obvious question. The four setup commits land seconds apart because the V2 repo was seeded from design documents drafted in October, after a feasibility prototype. Say so in the documentation rather than hope nobody notices ([presentation note §3](<../research_notes/Making DonorBridge impressive/presentation_strategy.md>)).

### Demo choreography

Each case opens with its on-screen label and a one-line prediction.

- **Normal case 1** is the 6-family example. Greedy takes (2,3,4) for 3 transplants; Exact takes (1,4)+(2,5,3) for 5. At p = 0.6, two simple swaps (1.44) beat the count-picked plan (1.37) [T].
- **Normal case 2** shows a random Lab pool (14 families, seed 5), where greedy finds 3 and Exact 6 [M]. Then 1,000 futures rain into a histogram that converges to k·pᵏ.
- **The edge case** is a night-before failure on `make_pool(10, seed=1)`. The plan at p = 0.8 is [(2,9,3), (4,6,10)]. Arrow 6→10 fails, the ring collapses, the embedded swap (4,10) recovers 2 transplants, and a wider re-solve finds (4,6,7) to recover all 3 [M] ([exp2b_night_before_demo.py](/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration/exp2b_night_before_demo.py)). If time allows, add a 15-second textbook boundary case: a 4-family pool (seed 0) with zero rings, where the right answer is zero and nothing crashes.

Keep a recorded video of all three cases. Switch to it if anything hangs for more than 10 seconds.

### AI section

Criterion 6 is the largest documentation gap: no `AI_LOG.md` exists, although [SimplePlan.md](../SimplePlan.md) leaves it as an open choice. Follow university guidance [L] ([Loughborough](https://www.lboro.ac.uk/students/handbook/assessments/assessment-information/generative-ai/)):

- Name the tool.
- Say where it was used.
- Say how its output was checked.
- Say what the team did itself.

Present it as three columns (AI helped / we did / how we checked), delivered by a teammate who wrote their own file with hints.

Disclose that the robustness, recourse and timing experiments behind this report were run with AI assistance, and that the team re-ran them in the repo before quoting them. The "AI was wrong" story must be true and confirmed by the team. The research surfaced several candidates whose origin the team must confirm:

- The "about a minute" claim (the saved run took 140 s).
- The "0.25 s per solve" in the instructions (measured median 0.14 s).
- The `ExactSolver` docstring's "about 15 families".
- A mislabelled citation in [original_plan.md](../docs/original_plan.md). It links "failure-aware kidney exchange" to arXiv 1606.01623, which is actually the PICEF paper ([arXiv 1606.01623](https://arxiv.org/abs/1606.01623)); the failure-aware paper is [doi 10.1287/mnsc.2018.3026](https://pubsonline.informs.org/doi/10.1287/mnsc.2018.3026).
- The tie-break artefact itself.

### Revised answers for Q&A

Drill these:

- **"How confident are you in 0.82?"** "500 pools give 0.816–0.829, and the formula explains why."
- **"Why does count lose?"** "Only when ties go toward unneeded 3-way rings; the UK's tie rule fixes it."
- **"Why stop at 3?"** "4-way adds at most 1.1%."
- **"What about a national pool?"** "p\* rises to 0.88, but pooling itself adds more transplants than 3-way rings."

Retire the draft line "lower p for sensitised patients pushes p\* up". It was never measured. The sensitisation that was measured, through sparser arrows, pushes p\* down.

### Fact corrections before slides

Correct these before they reach a slide ([India note §9](<../research_notes/Making DonorBridge impressive/india_policy_context.md>)):

- Kute et al. counted **1,839 transplants in 866 exchanges**, not 1,839 exchanges.
- National swap guidelines were released on 3 August 2026, but their text, and any cycle-length rule, has not been found ([PIB, 3 Aug 2026](https://www.pib.gov.in/PressReleasePage.aspx?PRID=2293718&reg=48&lang=1)).
- Say the portal "is designed to allow" national matching, not that it already does.
- The Delhi High Court directed the committee to examine feasibility; it did not order approval itself.
- The 0.89 and the "33% for wife–husband pairs" figures are US-derived.

### Documentation package

Submit a tagged commit (for example `v1.0-submission`) containing:

- A README with four commands: sync, check, run, demo.
- `docs/DESIGN.md`, organised by the six rubric criteria.
- `RESULTS.md`, with the label legend, the tables above and the reproduction command.
- `results/run_metadata.json`.
- `AI_LOG.md`.
- A scripted edge-case demo.
- A team-contribution table.
- Sources and model licences.

## Verify these numbers before they reach a slide

Most new findings are [M] measurements from scratch scripts, and several used a faster HiGHS engine rather than the repo's pulp path. The rule before any slide: re-run the result through the team's own new functions (A1–C7), on the presenting laptop, and quote the repo's output.

The first table settles the numbers where the notes disagree.

| Number | Note A | Note B | Reconciled reading |
|---|---|---|---|
| Spread of 20-pool p\* | 10 batches, seeds 0–199: 0.792–0.835, SD 0.011 | 25 batches, seeds 0–499: 0.792–0.861, SD 0.017 | Quote 0.79–0.86 for a single run; 500-pool CI for the estimate |
| "Count loses below" | 0.84 (6-point interpolation, 20 pools) | 0.838 exact (20); 0.820 (500); 0.666–0.829 by tie rule | A tie-break artefact; show as a band |
| Tissue 0.70, coupled | 12.3%, p\* 0.800 (107 pools) | 11.5%, p\* 0.809 (20 pools) | Consistent within noise; but the knob is confounded |
| Back-up gains at p = 0.8 / 0.5 | +18.8% / +28.2% (embedded swap only) | +19.5% / +30.8% (also reverse 3-cycle) | Same 20 pools; different recourse rule |
| Sensitisation-calibrated p\* | ≈ 0.72, +25.9% (20 pools, no spousal rule) | 0.728, +21.3–22.0% (100–500 pools, full Saidman) | Band 0.72–0.74; quote the full Saidman run |
| Repo arrow density | 24.7% (500 pools) | 25.6% (20 pools) | Sample difference |
| Sweep runtime | "about a minute" (code comment); 140 s (saved) | 29.9–30.6 s (M5 Pro) | Retime on the presenting laptop |
| Exact solver at 20 families | 0.15 s (seed 1) | 2.84 ms median, 195 ms worst (seeds 0–4) | Strongly pool-dependent |
| UK arrow density | about 10% (Delorme 2022) | 7.1% mean (Manlove & O'Malley Table 1) | "7–10%" |
| UK post-2008 rule | Keep every plain 2-cycle (Biró, Manlove & Rizzi 2009) | Effective 2-cycles first (Manlove & O'Malley 2014) | The chronology needs checking |
| IKDRC swaps in 2025 | 86 (Indian Transplant Newsletter) | 90 (IANS) | Say "about 90" |
| India transplants in 2025 | 20,138 (PIB) | 20,019 (Rajya Sabha, snippet only) | Use the PIB figure with its date |

The second table lists what still needs work before each number is safe to show.

| Claim | Label | What to do before it goes on a slide |
|---|---|---|
| p\* = 0.8226 on 20 pools | T, reproduced by M | Safe; show it with the band |
| 500-pool CI and gain = G1·(3p − 2) | M (research engine) | Re-run with A2's batch loop and print the 342/93 counts from the repo |
| Count-tie band | M | Re-run after A1 |
| Pool-size p\*, especially n = 400 | M; n = 400 has only 5 pools | Re-run with B1; drop n = 400 or label it |
| Saidman reproduction and p\* 0.73 | M vs L | Re-run after B4 is implemented |
| Back-up and Monte Carlo results | M; closed form flatters 3-way; assumes independent tests | Re-run B6 on 3–5 pools; present only with the caveats |
| Real-world p band 0.75–0.90 | D from L | Label it "implied, our arithmetic" |
| Monthly-rounds result | M; 10 seeds, no drop-out | Use only for comparisons |
| 4-way gain at 100 families | M; 2 pools | Quote the 50-family, 20-pool figure instead |
| Greedy gaps and ratio greedy | M | Re-run after C4 |
| All timings | M; one machine under load | Retime on the presenting laptop |
| Lab: seed 5 gives 3 vs 6; seed 0 gives zero rings; the night-before plan | M | Click through in the rebuilt app |
| Public URL works | Observed 404 on 2 Dec | Fix and confirm |
| IKDRC 7-way (Jan 2025); "eleven sets"; Karnataka "zero multi-pair" | L, single-source or snippet only | Avoid, or verify first |
| Per-country maximum exchange sizes in Europe | L; imperfect table extraction | Check against the published table |

## Conclusion

The research changed what DonorBridge's contribution is. The project set out to find a threshold. It turns out the threshold is almost a mechanical consequence of one structural fact: each useful 3-way ring buys exactly one extra family by breaking one swap. What decides whether India should allow 3-way rings is the programme around them, not the patients:

- **How large the pool is.** National pooling adds more transplants than 3-way rings do.
- **How rings are selected.** A solver's silent tie-break can turn a gain into a loss.
- **Whether a back-up swap is crossmatched.** This can remove the crossover altogether.
- **How reliably planned transplants actually happen.** That is the one number nobody in India has published.

That reframing, "p\* is a property of the programme", is the smart finding an evaluator will remember. It also gives NOTTO's new portal a concrete first measurement to collect.

The practical implication for the team is that rigour and showmanship now point the same way. The interactions that make the frontend memorable (predict p\*, tap a failing arrow, flip the tie rule, grow the pool) are exactly the levers the experiments showed matter. And each one rests on a beginner-readable function that one team member owns and can explain. Build those levers, quote only numbers the repo itself re-produces, and the talk becomes a live demonstration of what moves the answer.
