# Kidney exchange science for DonorBridge: should 3-way swaps be allowed, and below what final-crossmatch success rate p do they stop paying off?

Scope and method. These notes were compiled on 2 December 2026 from primary sources: papers fetched as full text and read, programme reports (NHSBT, Canadian Blood Services), and the May 2026 Delhi High Court judgment. Every claim carries a link. Where I only saw an abstract or a search snippet, the claim says so. "p" means the chance that one planned transplant (one arc) survives its final crossmatch and other checks. This matches `ring_value(ring, p) = k * p ** k` in `kidney_swap/rings.py`. No repo file was changed. I ran two scratch experiments that import the team's own `pool.py` and `rings.py` without editing them. Their scripts are in the session scratchpad, outside the repo, and their results are reported below as "my experiment".

Current DonorBridge model, for reference: Indian ABO mix (Agrawal 2014); every blood-compatible arc exists with a flat chance of 0.89 (`TISSUE_PASS_CHANCE`), with no PRA model; 2- and 3-cycles; ring value k·p^k; ILP with HiGHS. Headline: 3-way adds +10.7% at p = 1, and the gain falls below 5% at p* ≈ 0.82 (100 families × 20 pools). My re-run of the team's code reproduced these numbers exactly: 2-way 43.50 vs 3-way 48.15 at p = 1, gain 5.9% at p = 0.85 and 4.3% at p = 0.80.

---

## Q1. How do real programmes cap and value cycles?

### Takeaway
Almost every large programme caps cycles at 3, because all surgeries in a cycle must run at once and longer cycles break more often. The UK, and to a degree Spain, do not just count transplants. They prefer 3-way cycles that contain a back-up 2-way (a "back-arc" or "embedded 2-cycle"). That rule is exactly the failure hedge that DonorBridge's k·p^k value leaves out. India so far uses mostly 2-way swaps (87% of exchange transplants). A May 2026 Delhi High Court ruling held that the law does not limit swaps to two pairs.

### Cited Findings
**UK (UK Living Kidney Sharing Scheme, run by NHSBT; formerly called NLDKSS)**
- The UK definition of an optimal set of exchanges is a 5-level hierarchy agreed by NHSBT's Kidney Advisory Group: (1) maximise the number of *effective 2-cycles*; (2) then maximise size, i.e. the number of transplants; (3) then minimise the number of 3-cycles; (4) then maximise the number of back-arcs in 3-cycles; (5) then maximise total weight. — [Manlove & O'Malley, ACM J. Exp. Algorithmics 19 (2014), art. 2.6](https://eprints.gla.ac.uk/99667/)
- Definitions from the same paper. For a 3-cycle (vi→vj→vk→vi), a back-arc is an arc (vj, vi). The 3-cycle then contains an *embedded 2-cycle* {(vi,vj),(vj,vi)}. An *effective 2-cycle* is a 2-cycle, or a 3-cycle with at least one back-arc. "A back-arc can be seen as a form of fault-tolerance in a 3-cycle… if either d3 or r3 drops out… the pairwise exchange involving (d1,r1) and (d2,r2) might still be able to proceed." — [Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/)
- Why criterion 1 comes first: so that "the introduction of 3-way exchanges is not detrimental to the maximum number of pairwise exchanges that could possibly take place". Why criterion 3 exists: given two solutions of size 9, NHSBT prefers three 2-ways plus one 3-way over three 3-ways, "because of the additional logistical difficulty of carrying out 3-way exchanges". — [Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/)
- On 18 real UK matching runs (Jul 2008 to Oct 2012), relaxing criterion 1 gained only 1 transplant (246 → 247). Putting "maximise plain 2-cycles" first would have cost 27 transplants (219 vs 246). — [Manlove & O'Malley 2014, Table 3](https://eprints.gla.ac.uk/99667/)
- The UK allowed only pairwise exchanges at first. It has permitted 3-way exchanges since April 2008, "subject to the condition that the number of effective 2-cycles is first maximized". — [Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/)
- "The UK KEP only allows pairwise and three way exchanges to minimise the risk of immunological, clinical or logistical reasons preventing transplants proceeding to plan. Moreover, it prefers three-way exchanges that contain embedded pairwise exchanges… After the crossmatch results have been obtained, the KEP performs as many transplants as possible from the match run solution." The UK uses Edmonds' algorithm as a first step to maximise pairwise exchanges. — [Biró et al., "Modelling and optimisation in European KEPs", EJOR 291 (2021) 447–456](https://repub.eur.nl/pub/119804/REPUB_119804-OA.pdf)
- A 2025 survey reports that unpublished simulations on UK data still had "over 10,000 feasible solutions after optimising on the first four objectives". It describes a "cross-arc" objective, which maximises extra arcs inside a chosen exchange, as giving "additional recourse possibilities". — [Barkel, Colley, Delorme, Manlove & Pettersson, arXiv:2504.04091 v2 (Aug 2025)](https://arxiv.org/pdf/2504.04091)
- Current UK practice (April 2020 to March 2024): 670 transplants came from matching runs, split by group type as 126 in 2-transplant cycles, 118 in 3-transplant cycles, 215 in 2-transplant chains and 211 in 3-transplant chains. No longer exchange type is listed. Matching runs are quarterly. — [NHSBT Living Donor Kidney Transplantation report 2023/24, Table 4.5](https://nhsbtdbe.blob.core.windows.net/umbraco-assets-corp/34297/nhsbt-living-donor-kidney-transplantation-report-2324.pdf)

**Spain, the Netherlands and other European programmes**
- Spain: multiple HLA labs and two rounds of testing. "In the first round an optimal solution is tested and in the second round an alternative solution, where the cancelled cycles are intended to be repaired." Spain and the UK both maximise back-arcs (criterion 4 in the EJOR list). Spain uses a polynomial-time heuristic built on Edmonds' algorithm that searches for cycles of length 2 and 3. — [Biró et al. EJOR 2021](https://repub.eur.nl/pub/119804/REPUB_119804-OA.pdf)
- Netherlands: one central HLA lab. "If a positive crossmatch is found the match run will be repeated… until the crossmatch tests are negative." Countries with a central lab "may therefore allow longer cycles". — [Biró et al. EJOR 2021](https://repub.eur.nl/pub/119804/REPUB_119804-OA.pdf). Dutch exchanges have run "up to 4 pairs" (284 transplants, 2004–2016). — [Biró et al., Transplantation 103 (2019) 1514–1522, author version](https://orbi.uliege.be/bitstream/2268/231983/1/2018%20-%20Transplantation%20-%20Building%20Kidney%20Exchange%20Programmes%20in%20Europe.pdf)
- General rule: "many programmes put upper bounds on the cycle length (3 is a common bound) or prioritise shorter cycles… Larger countries with multiple HLA labs can mitigate the failure risks by selecting solutions with back-up options, e.g., three-cycles with embedded two-cycles (UK and Spain)." — [Biró et al. EJOR 2021](https://repub.eur.nl/pub/119804/REPUB_119804-OA.pdf)
- Simultaneity drives the cap: "Most KEPs require transplantations for all donors and pairs in a same cycle to occur simultaneously to avoid withdrawal of donors… a simultaneity requirement poses restrictions on exchange cycle length." The Czech Republic and Poland do not require simultaneity, and the Czech programme has run a 7-way exchange. — [Biró et al. EJOR 2021](https://repub.eur.nl/pub/119804/REPUB_119804-OA.pdf)
- Longest exchange conducted per country as of the 2017 survey, read from a table whose text extraction was imperfect: Austria 3, Belgium 3, Czech Republic 7, France 2, Italy 2, Netherlands 4, Poland 3, Portugal 3, Spain 3, UK 3. France allowed only 2-way at the time. — [Biró et al. Transplantation 2019, Table 1](https://orbi.uliege.be/bitstream/2268/231983/1/2018%20-%20Transplantation%20-%20Building%20Kidney%20Exchange%20Programmes%20in%20Europe.pdf). *Caveat: check the per-country values against the published table before quoting them on a slide.*
- Scandinavia (STEP) allowed 2-way exchanges only at launch, in 2017. — [Biró et al. Transplantation 2019](https://orbi.uliege.be/bitstream/2268/231983/1/2018%20-%20Transplantation%20-%20Building%20Kidney%20Exchange%20Programmes%20in%20Europe.pdf)

**United States**
- "At both the United Network for Organ Sharing (UNOS) US-wide exchange and the UK's NLDKSS, K = 3", where K is the cycle cap. Chains are capped too, because matches fail before transplant. — [Dickerson, Manlove, Plaut, Sandholm & Trimble, "Position-indexed formulations for kidney exchange" (EC 2016), arXiv:1606.01623](https://arxiv.org/pdf/1606.01623)
- "UNOS allows 2- and 3-way exchanges and 4-way chains for logistical reasons. Among the 173 transplants performed between 2010-2015, 52 were through 2-way exchanges 75 through 3-ways and 46 through altruistic chains." — [Biró et al. Transplantation 2019](https://orbi.uliege.be/bitstream/2268/231983/1/2018%20-%20Transplantation%20-%20Building%20Kidney%20Exchange%20Programmes%20in%20Europe.pdf)
- The US has three national programmes (UNOS, the National Kidney Registry and the Alliance for Paired Donation) plus many single-centre ones. NKR and APD search for exchanges "immediately after each registration". — [Biró et al. Transplantation 2019](https://orbi.uliege.be/bitstream/2268/231983/1/2018%20-%20Transplantation%20-%20Building%20Kidney%20Exchange%20Programmes%20in%20Europe.pdf)

**Canada (the Canadian Blood Services KPD programme)**
- Match cycles run about every four months, with 140–150 pairs and about 8 non-directed anonymous donors (NDADs) in each. Exchange types are paired exchange (2-way), "closed chain" (a cycle with more than 2 pairs) and "domino chain" (started by an NDAD). Of 664 transplants up to 2018, 393 (59%) came from domino chains. — [Canadian Blood Services, KPD national data report 2009–2018](https://profedu.blood.ca/sites/default/files/kpd-eng_2018.pdf)
- I did not find the official Canadian cycle cap. A paper that uses Canadian instances uses caps of 6 for both cycles and chains, citing CBS (2019). — search snippet only, see Gaps.

**Australia and New Zealand (ANZKX)**: no official cycle cap found; see Gaps.

**India**
- A multicentre cohort of 1,839 kidney exchange transplants at 65 centres (2000–2024). Exchange sizes: 1,594 (87%) from 2-way, 147 (8%) from 3-way, 44 (2%) from 4-way, 20 (1%) from 5-way, 24 (1%) from 6-way and 10 (0.5%) from 10-way exchanges. Allocation guidelines included: "Simple two-way exchanges, and simultaneous surgeries were considered for less experienced transplant centres in order to avoid donor renege", plus a thorough work-up before allocation "to avoid chain collapse". — [Kute et al., Lancet Regional Health – Southeast Asia 2025, doi:10.1016/j.lansea.2025.100597 (PMC12152598)](https://doi.org/10.1016/j.lansea.2025.100597)
- At IKDRC Ahmedabad, 2000–2016: 124 two-way, 14 three-way, one 4-way and one 6-way exchange, giving 300 transplants. Policy: "Use short (2- or 3-way) versus long chain to avoid logistical problems." — [Kute et al., Transplant International 30 (2017) 679–688](https://www.frontierspartnerships.org/articles/10.1111/tri.12956/pdf)
- **New in 2026.** The Delhi High Court (W.P.(C) 7473/2026, decided 26.05.2026) set aside an Authorisation Committee refusal of a 4-way swap. It held that Section 9(3A) of THOTA's "first donor"/"second donor" wording describes procedure only, and that multi-party swaps "ought not to be restricted only between two pairs". The court records that Karnataka issued "Administrative Guidelines for Multi-Pair Kidney Paired Exchange (Swap) Transplantation" on 04.04.2026. Those guidelines say THOTA contains no "express prohibition on multi-pair exchanges". Kerala's 2018 order also allows more than one pair, with matching by an NIC computer algorithm and simultaneous donor surgery. In that case, three of the four recipients were highly sensitised. — [Delhi High Court judgment PDF](https://delhihighcourt.nic.in/app/showFileJudgment/59626052026CW74732026_123111.pdf)

### Inferences
- The UK rule amounts to valuing 3-cycles under failure, but by lexicographic rules rather than probabilities. An "effective 2-cycle" is a 3-cycle that still gives at least one 2-way if the third pair fails. DonorBridge's k·p^k treats every 3-cycle as all-or-nothing, so it undervalues 3-cycles that contain back-arcs. This is the single most important modelling gap (see Q3).
- The cycle cap of 3 rests on simultaneity, meaning 6 operating theatres on one day, not on optimisation. The p* question is therefore a fair way to frame the 3-vs-2 choice for India. The Delhi ruling and Karnataka's guidelines make it a live policy question as of 2026.
- India's 8% share of transplants from 3-way exchanges is far below the US UNOS figure (75 of 173 transplants from 3-ways, 2010–2015). India's swaps are mostly ABO-driven (Q5) and usually arranged within one centre.

### Gaps
- No official cycle or chain caps found for Canada's KPD programme or for ANZKX. The CBS 2018 report and the ANZKX patient pages (e.g. https://www.donatelife.gov.au/ANZKX/information-patients) describe chains but give no cap.
- I could not open the current NHSBT matching policy document, so I cannot confirm that the 2008–2012 5-level hierarchy is unchanged today. The 2025 survey says the UK "uses five hierarchical objectives" ([arXiv:2504.04091](https://arxiv.org/pdf/2504.04091)).
- Whether Indian centres crossmatch back-arcs, or execute embedded 2-ways when a 3-way fails, is undocumented.

---

## Q2. Failure-aware matching (Dickerson, Procaccia & Sandholm): rates used, gains, and the cycle-length finding

### Takeaway
Dickerson et al. showed that maximising *expected* transplants (DonorBridge's `three_by_expected`) beats maximising the *count* when failure rates are realistic. The gain was +18–29% in simulations on real UNOS graphs at a 70% arc failure rate. Their theory gives the same 2-vs-3 tipping point that DonorBridge uses: a 3-cycle beats a 2-cycle only when the arc failure rate f < 1/3, i.e. p > 2/3.

### Cited Findings
- Published version: J. P. Dickerson, A. D. Procaccia, T. Sandholm, "Failure-Aware Kidney Exchange", *Management Science* 65(4):1768–1791 (2019), doi:10.1287/mnsc.2018.3026. The conference version appeared at ACM EC 2013, pp. 323–340. — [NSF PAR copy](https://par.nsf.gov/servlets/purl/10120603)
- Motivation: "In the case of the UNOS exchange, 93% of matches fail." For recommended UNOS matches, 27 Oct 2010 to 12 Nov 2012: about 7% led to transplant and 93% failed. Of the failures, 49% were not themselves the cause (the cycle or chain failed elsewhere) and 44% were the cause. About 16% of all matches failed on a positive crossmatch. So "roughly 7/(16+7) ≈ 30% of these crossmatches came back negative". — [Dickerson et al. 2019](https://par.nsf.gov/servlets/purl/10120603)
- Failure models used: (i) a constant arc failure rate of 70%, which they call optimistic because it covers crossmatch failures only; (ii) a bimodal model, in which 25% of arcs have failure ~U[0.0, 0.2] and 75% have ~U[0.8, 1.0], for an overall mean of 70%; (iii) normal(0.7, σ) with σ ∈ {0.1, 0.2}. — [Dickerson et al. 2019](https://par.nsf.gov/servlets/purl/10120603)
- Gains on 161 real UNOS match runs (Oct 2010 to Nov 2014), using the UNOS cycle cap: the failure-aware method gives +0.15 expected transplants per match run at a constant 70% failure rate and +1.38 per run under the bimodal model. Mean per run: constant 0.52 → 0.67; bimodal 0.51 → 1.89. Both differences are significant at p < 10^−10. Aggregated, the gain is +18.4% at a constant rate, rising to 18.8% and 28.5% as σ rises to 0.1 and 0.2. — [Dickerson et al. 2019, §4.2–4.3, Table 1](https://par.nsf.gov/servlets/purl/10120603)
- Cycle-length finding: "u(c2) = 2(1−f)^2 and u(c3) = 3(1−f)^3. When f < 1/3, u(c2) < u(c3), so the optimizer favors 3-cycles over 2-cycles. When f > 1/3, u(c2) > u(c3)." When the true and assumed rates fall on different sides of 1/3, the optimiser is either "incorrectly optimistic—resulting in the use of too-risky 3-cycles—or incorrectly pessimistic". — [Dickerson et al. 2019, §4.4](https://par.nsf.gov/servlets/purl/10120603)
- Robustness (Table 3, versus deterministic matching): when the true f ≥ 0.4, failure-aware matching with any assumed f′ ≥ 0.4 gains 0.11–0.17 transplants per run. When the true f ≤ 0.3, assuming f′ ≥ 0.4 loses up to 1.15 per run, while assuming f′ ≤ 0.3 neither helps nor hurts. "In practice, f ≈ 0.7 ≫ 1/3." — [Dickerson et al. 2019, Tables 2–3](https://par.nsf.gov/servlets/purl/10120603)
- Higher variance in failure probabilities lets count-maximising matching include "a 3-cycle with edges that are likely to fail instead of a smaller 2-cycle with more reliable edges". — [Dickerson et al. 2019, §4.3](https://par.nsf.gov/servlets/purl/10120603)
- Chain value under failure: if an arc sits at position k of a chain, it is worth p^k of its weight, "the probability that the underlying chain will execute at least through its first k arcs". A cycle of size |c| executes with probability p^|c|. Equal p for all arcs can be justified "so that already-sick patients—who will likely have higher failure rates—are not further marginalized". — [Dickerson et al. (PICEF), arXiv:1606.01623, §6.1](https://arxiv.org/pdf/1606.01623)
- A theorem in the paper's Figure 3 example shows a smaller matching that beats a larger one in expectation, by more than q^2 − 6q^4, which is positive for q < 0.41 ("a realistic value"). — [Dickerson et al. 2019](https://par.nsf.gov/servlets/purl/10120603)

### Inferences
- DonorBridge's 2/3 threshold (`3p^3 > 2p^2 ⟺ p > 2/3`) is exactly Dickerson's f < 1/3 boundary, so the team can cite it. Dickerson's 70% failure rate (p = 0.3) comes from the UNOS pool, which is hard to match (about 60% highly sensitised, per the price-of-fairness paper in Q9). It is not a sensible central value for India (see Q4).
- The headline gain from failure-aware matching is largest when failure probabilities vary a lot between arcs (bimodal). DonorBridge's uniform p understates that benefit (see Upgrade 5).

### Gaps
- Dickerson's dynamic simulations (§7–8) were not read in detail, so I cannot quote their dynamic-pool numbers.

---

## Q3. Recourse: back-arcs and embedded 2-cycles, and the exact expected-transplant formula

### Takeaway
If the back-arc is also crossmatched and the embedded 2-way goes ahead when the 3-way fails ("internal recourse"), a 3-cycle with k back-arcs is worth **E(k) = 3p³ + 2·[1 − (1 − p²)^k − p³·(1 − (1 − p)^k)]** expected transplants. I checked this by enumerating every arc outcome. With one back-arc, E(1) = 3p³ + 2p² − 2p⁴, which is always at least the 2p² of its embedded 2-cycle. In DonorBridge's own pools 96% of 3-cycles have at least one back-arc. Valuing them this way makes 3-way swaps pay off at every p from 1.0 down to 0.5, so p* disappears. The literature shows recourse is worth about +10% (internal) to +22% (subset) at p = 0.8.

### Cited Findings
- Internal recourse (Pedroso 2014): select cycles, crossmatch every arc inside the selected cycles' vertex sets, and if an arc fails, choose an "embedded, or internal, cycle instead". Each cycle's weight is then "the expected optimal value of KEP over the subgraph induced by cycle c". Subset recourse (Klimentova et al. 2016) packs small vertex *subsets* instead of cycles. "In the United Kingdom, the NHS has included limited recourse of this nature." — [Smeulders, Bartier, Crama & Spieksma, "Recourse in Kidney Exchange Programs", INFORMS J. Computing 34(2) (2022) 1191–1206](https://www.win.tue.nl/~fspieksma/papers/IJoC2022paper.pdf)
- Klimentova, Pedroso & Viana (Computers & OR 2016) report "a clear superiority of a newly proposed scheme, subset-recourse" (abstract only). — [INESC TEC repository](https://repositorio.inesctec.pt/handle/123456789/4102)
- Sizes of the effect from Smeulders et al., Tables 1–2: Saidman graphs, N = 25 pairs, K = 3, no NDDs, each **vertex** succeeding with probability p, 10 instances per row.

  | p | No recourse | Internal recourse | Subset recourse |
  |---|---|---|---|
  | 0.8 | 5.55 | 6.12 | 6.78 |
  | 0.6 | 3.16 | 3.90 | 4.60 |
  | 0.4 | 1.52 | 1.83 | 2.32 |
  | 0.2 | 0.35 | 0.45 | 0.65 |

  At p = 0.8, internal recourse is about +10% over no recourse and subset recourse about +22%. Their own "selection" model, which chooses which arcs to crossmatch under a test budget B, adds up to 12.5% over internal recourse at low p. — [Smeulders et al. 2022](https://www.win.tue.nl/~fspieksma/papers/IJoC2022paper.pdf). *Note: the No-recourse and Internal/Subset-recourse columns come from two different tables (Tables 2 and 1). Both cover the same instance class, but compare them with care.*
- Smeulders et al. also argue that equal success probabilities have "an ethical argument" behind them: they protect more vulnerable patients. — [Smeulders et al. 2022](https://www.win.tue.nl/~fspieksma/papers/IJoC2022paper.pdf)
- Survey view (2025): "A specific instance of internal recourse arises when a back-arc within a cycle of length 3 gives an embedded cycle of length 2, which may proceed if the longer cycle fails… internal recourse has been shown to improve the number of transplants that proceed in practice." Alvelos et al. (2019) assume equal failure probabilities for all nodes and all arcs, "which allows for internal recourse". Carvalho et al. (2021) give ILP models for different recourse policies. — [Barkel et al. 2025, arXiv:2504.04091 §2.5](https://arxiv.org/pdf/2504.04091)
- UK evidence that back-arcs are common in chosen solutions: across the 18 UK runs, 2008–2012, the identified solutions contained 56 2-cycles and 65 3-cycles, and 111 effective 2-cycles (N2) in total. — [Manlove & O'Malley 2014, Table 1](https://eprints.gla.ac.uk/99667/). *My arithmetic: 111 − 56 = 55, so about 85% of selected 3-cycles had a back-arc. This assumes N2 does not count short chains. The UK optimiser actively prefers back-arcs.*

**Derivation (my own, checked by brute-force enumeration of all 2^6 arc outcomes).** Take a 3-cycle A→B→C→A, with every arc succeeding independently with probability p. A back-arc is B→A, C→B or A→C, and each one creates an embedded 2-cycle using one cycle arc plus the back-arc. Let k be the number of back-arcs (0 to 3). Policy: run the 3-cycle if all 3 arcs pass; otherwise run one embedded 2-cycle whose two arcs both pass, if any. This is UK-style, and only one 2-cycle fits because all of them share pairs. Then:
- P(3-cycle runs) = p³, giving 3 transplants.
- P(at least one embedded 2-cycle survives) = 1 − (1 − p²)^k, because the k embedded 2-cycles use disjoint pairs of arcs.
- P(3-cycle runs AND some embedded 2-cycle survives) = p³·(1 − (1 − p)^k), because given the 3-cycle's arcs pass, we only need one back-arc to pass.
- **E(k) = 3p³ + 2·[1 − (1 − p²)^k − p³·(1 − (1 − p)^k)]**
  - k = 0: E = 3p³ (DonorBridge's current value)
  - k = 1: E = 3p³ + 2p²(1 − p²) = **3p³ + 2p² − 2p⁴**
  - k = 2: E = 3p³ + 4p² − 6p⁴ + 2p⁵
  - k = 3, embedded 2-cycles only: E = 3p³ + 2·[1 − (1 − p²)³ − p³(1 − (1 − p)³)]
  - k = 3, full internal recourse, which can also run the *reverse* 3-cycle A→C→B→A: E = 3(2p³ − p⁶) + 2·[1 − (1 − p²)³ − 2p³(1 − (1 − p)³) + p⁶]

Numerical check (enumeration and formula agree to 4 decimals):

| p | 2-cycle 2p² | 3-cycle, 0 back-arcs | 1 back-arc | 2 back-arcs | 3 back-arcs (full recourse) |
|---|---|---|---|---|---|
| 1.00 | 2.000 | 3.000 | 3.000 | 3.000 | 3.000 |
| 0.90 | 1.620 | 2.187 | 2.495 | 2.671 | 2.916 |
| 0.82 | 1.345 | 1.654 | 2.095 | 2.373 | 2.741 |
| 0.80 | 1.280 | 1.536 | 1.997 | 2.294 | 2.685 |
| 0.70 | 0.980 | 1.029 | 1.529 | 1.885 | 2.340 |
| 2/3 | 0.889 | 0.889 | 1.383 | 1.745 | 2.206 |
| 0.60 | 0.720 | 0.648 | 1.109 | 1.466 | 1.916 |
| 0.50 | 0.500 | 0.375 | 0.750 | 1.063 | 1.453 |

- If whole pairs can also fail (a pair drops out with probability 1 − q), the one-back-arc formula becomes E = 3q³p³ + 2(q²p² − q³p⁴). A back-arc only helps when the failing pair is the third one, as Manlove & O'Malley note. (My derivation; it reduces to the formula above when q = 1.)

**My experiment** (scratch script; imports the team's `make_pool` and `find_rings` unchanged; 20 pools × 100 families; seeds 0–19; HiGHS ILP; "rec-aware" means the ILP uses E(k), with the reverse cycle allowed for k = 3):
- 3-cycles by number of back-arcs, across all 20 pools: 0 → 4,364 (3.9%); 1 → 43,409 (38.5%); 2 → 51,257 (45.4%); 3 → 14,702 (13.0%).

| p | 2-way only | 3-way, current k·p^k | gain | 3-way, rec-aware E(k) | gain |
|---|---|---|---|---|---|
| 1.00 | 43.50 | 48.15 | +10.7% | 48.15 | +10.7% |
| 0.90 | 35.23 | 37.87 | +7.5% | 40.63 | +15.3% |
| 0.85 | 31.43 | 33.28 | +5.9% | 36.92 | +17.5% |
| 0.80 | 27.84 | 29.03 | +4.3% | 33.28 | +19.5% |
| 0.70 | 21.32 | 21.54 | +1.1% | 26.32 | +23.5% |
| 0.60 | 15.66 | 15.66 | 0.0% | 19.91 | +27.1% |
| 0.50 | 10.88 | 10.88 | 0.0% | 14.22 | +30.8% |

- Plans chosen by the current k·p^k but *executed* with internal recourse gain +12–13% at p between 0.95 and 0.70. At p ≤ 0.65 they gain nothing, because the current ILP then picks no 3-cycles.
- **My second experiment (sparser, PRA-based graph).** Same code and seeds, but each patient gets a Saidman PRA band (low/medium/high at 0.7019/0.20/0.0981, positive-crossmatch chance 0.05/0.45/0.90). India's ABO mix is kept and there is no spousal rule. A pair joins if ABO-incompatible or its own crossmatch is positive. Arc density is 22.9%, still denser than the UK's ~10%. 3-cycles by back-arcs: 0 → 3,275 (7.2%), 1 → 23,734 (51.9%), 2 → 16,344 (35.7%), 3 → 2,402 (5.2%).

  | p | 2-way | 3-way, k·p^k | gain | 3-way, rec-aware | gain |
  |---|---|---|---|---|---|
  | 1.00 | 44.00 | 55.40 | +25.9% | 55.40 | +25.9% |
  | 0.90 | 35.64 | 42.20 | +18.4% | 46.28 | +29.8% |
  | 0.85 | 31.79 | 36.45 | +14.7% | 41.81 | +31.5% |
  | 0.80 | 28.16 | 31.23 | +10.9% | 37.49 | +33.1% |
  | 0.75 | 24.75 | 26.52 | +7.2% | 33.33 | +34.6% |
  | 0.70 | 21.56 | 22.29 | +3.4% | 29.32 | +36.0% |
  | 0.65 | 18.59 | 18.75 | +0.9% | 25.49 | +37.1% |

  Without recourse, p* interpolates to **≈ 0.72**, matching the earlier prototype's 0.72–0.77. With recourse there is again no p*.

### Inferences
- **This is the biggest finding for the talk.** Under the UK/Spain practice of crossmatching back-arcs and falling back to the embedded 2-way, the gain from 3-ways *grows* as p falls in DonorBridge's model, and p* does not exist down to p = 0.5. With recourse, the p* answer depends on the *recourse policy* as much as on p. Present both: "without recourse p* ≈ 0.82; with UK-style back-arc recourse, 3-ways pay at every p we tried".
- Why the effect is so large here: the flat 0.89 tissue chance makes the graph very dense, so 96% of 3-cycles have back-arcs. The PRA run (23% density) still has 93% of 3-cycles with at least one back-arc, and recourse still removes p*. Real UK graphs are sparser still (about 10% density, Q7), so the recourse bonus there is probably smaller than these runs show. The UK's selected 3-cycles nonetheless had a back-arc about 85% of the time, because the optimiser seeks them out.
- Two robust conclusions hold across both generators. (a) Without recourse, p* is 0.72 with the PRA graph and 0.82 with the flat 0.89 graph, so p* depends heavily on how dense the graph is assumed to be. (b) With back-arc recourse, 3-ways never fall below +5% down to p = 0.5 or 0.65.
- The comparison is not entirely free. A 3-cycle with k back-arcs needs 3 + k crossmatches, against 2 for a 2-cycle. Smeulders et al. show that the number of tests (B) is the real budget. A fair slide states the extra tests, e.g. "+k lab crossmatches per 3-way".
- Back-arcs protect against *arc* failures (a positive crossmatch) and against the *third* pair dropping out, not against a pair inside the embedded 2-cycle dropping out.

### Gaps
- No Indian data on whether back-arcs are crossmatched or embedded 2-ways executed.
- Klimentova et al. 2016 full text not read; their exact subset-recourse numbers are not reported here.

---

## Q4. Realistic arc and crossmatch failure rates: what range of p is realistic?

### Takeaway
Mature European and Canadian programmes, with good virtual crossmatching, convert about 58–70% of identified transplants. Translated per arc, that implies **p ≈ 0.77–0.89**. US multi-centre programmes with highly sensitised pools convert only 7–16% of offers, i.e. p ≈ 0.3–0.5 per arc. DonorBridge's p* ≈ 0.82 therefore sits *inside* the realistic UK/Canada band, which makes the 3-way question genuinely close. No published Indian failure or cancellation rate was found.

### Cited Findings
**UK**
- 2008–2012: "325 potential transplants were identified, comprising 56 pairwise and 65 3-way exchanges, 8 short chains and 2 unmatched altruistic donors. These resulted in 188 actual transplants. This total comprised 42 pairwise and 30 3-way exchanges… implying that roughly 58% of identified potential operations proceeded to transplant." Reasons given: more detailed crossmatching after the run "may lead to new incompatibilities", and "a donor or recipient may become ill". — [Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/)
- April 2020 to March 2024: "Overall, 70% of transplants identified through the paired donation scheme have proceeded to transplant." 48% of registered recipients were transplanted. — [NHSBT LDKT report 2023/24, §4.1.2](https://nhsbtdbe.blob.core.windows.net/umbraco-assets-corp/34297/nhsbt-living-donor-kidney-transplantation-report-2324.pdf). The 2025 survey gives "around 69%" for 2019–2023 ([arXiv:2504.04091](https://arxiv.org/pdf/2504.04091)).

**Canada**
- Of 320 proposed chains (this includes 2-way exchanges and cycles), 203 (63%) were completed. Completion by final chain length (completed without repair / with repair / collapsed): 1–2 transplants 56/11/33%; 3 transplants 55/14/31%; 4: 45/20/36%; 5: 40/17/44%; 6: 38/10/52%. "Half of chains with six transplants collapsed." — [CBS KPD report 2009–2018](https://profedu.blood.ca/sites/default/files/kpd-eng_2018.pdf)

**United States**
- UNOS, 2010–2012: 7% of recommended matches were transplanted, and about 30% of performed crossmatches were negative. — [Dickerson et al. 2019](https://par.nsf.gov/servlets/purl/10120603)
- UNOS by end of 2015: 2,246 matches identified in virtual crossmatch, 173 transplants. "The high (90%) failure rate is the main issue in the US system", partly because centres register only hard-to-match pairs. — [Biró et al. Transplantation 2019](https://orbi.uliege.be/bitstream/2268/231983/1/2018%20-%20Transplantation%20-%20Building%20Kidney%20Exchange%20Programmes%20in%20Europe.pdf)
- Alliance for Paired Donation, 2007–2014: 447 offers; offer success 21.9% (cycles 14.5%, NEAD chain segments 26.6%); 1-way success 15.5%. Among identifiable failure reasons: positive lab crossmatch 28%, centre declined donor 17%, pair transplanted elsewhere 14%. "The APD has never completed an entire optimized solution as the computer first suggested." The virtual-crossmatch false-negative rate fell from 19% (2009) to 7% (2014). The share of recipients with PRA ≥ 80% rose to about 49% by 2014. — [Fumo et al., Am J Transplant 15 (2015) 2646–2654, PMC5551043](https://pmc.ncbi.nlm.nih.gov/articles/PMC5551043)

**Dependence on sensitisation**
- UK 2020–2024, share of registered recipients transplanted by calculated reaction frequency (cRF): 0–9%: 57%; 10–84%: 58%; 85–94%: 45%; 95–99%: 32%; 100%: 2%. — [NHSBT LDKT report 2023/24, Table 4.3](https://nhsbtdbe.blob.core.windows.net/umbraco-assets-corp/34297/nhsbt-living-donor-kidney-transplantation-report-2324.pdf)
- Saidman et al. 2006 modelled positive-crossmatch probabilities of 5% (low PRA), 45% (medium) and 90% (high) for a random donor. — [Saidman et al., Transplantation 81 (2006) 773–782](https://stanford.edu/~alroth/papers/SaidmanRothSonmezUnverDelmonico.Transplantation.2006.pdf)

**India**
- IKDRC: 484 pairs registered, July 2011 to July 2016, of which 248 were transplanted (51.2%). Those not transplanted were mostly waiting O-group patients, and death "due to economic constraints in receiving dialysis" was the most common outcome. Virtual crossmatching was used for sensitised patients. There is no figure for matched-but-cancelled swaps. — [Kute et al. 2017](https://www.frontierspartnerships.org/articles/10.1111/tri.12956/pdf)
- India's reasons for joining an exchange: ABO incompatibility 87%, compatible pairs 7%, sensitisation 6%. — [Kute et al. 2025](https://doi.org/10.1016/j.lansea.2025.100597)

### Inferences
- **Implied per-arc p (my arithmetic, treating each identified transplant as needing its exchange's arcs to pass):**
  - UK 2008–2012 pairwise: 42/56 = 0.75 = p² → p ≈ 0.87.
  - UK 3-way: 30/65 = 0.46 = p³ → p ≈ 0.77. Some failed 3-ways may have run as embedded 2-ways, which would push this p up.
  - UK 2020–2024 overall 70%: p ≈ 0.84 if all were 2-way, ≈ 0.89 if all were 3-way.
  - Canada, 1–2-transplant "chains": 67% completed → p ≈ 0.82; 56% without repair → p ≈ 0.75.
  - UNOS/APD: p ≈ 0.3–0.5.
- So a defensible "realistic band" for a mature national programme is **p ≈ 0.75–0.90**. This makes DonorBridge's p* ≈ 0.82 a borderline result: in a UK-like programme without recourse, 3-ways sit right at the 5% line. That is a better story than a clear yes or no.
- India's pool is mainly ABO-incompatible pairs, not sensitised ones. Sensitised patients are the main source of positive crossmatches, so Indian arc-level p could be at the higher end, assuming good HLA typing. This is an inference, not data.

### Gaps
- No Indian figure for the share of matched swaps cancelled before surgery, or for why. Searches of Kute et al. papers and news found none. Treat India's p as unknown; sweep it.
- The NHSBT 2024/25 report URL returned "BlobNotFound", so the newest UK conversion rate was not checked.
- I found no per-exchange-type (2-way vs 3-way) conversion rate for UK 2020–2024. The UK 3-cycle transplant count of 118 is not divisible by 3, which suggests some partial or embedded execution or a counting convention I could not confirm.

---

## Q5. Pool size, under-demanded pairs, and the share of gains from 3-cycles

### Takeaway
In the standard simulations, 3-way swaps add about +27% transplants at 25 pairs, +25% at 50 and +20% at 100. 4-way swaps add only about 1–5% more. Most of the 3-way gain comes from scarce "over-demanded" pairs, typically pairs with an O donor who joined because of a positive crossmatch, and from odd-sized groups of same-blood-type pairs. Real sparse pools show *bigger* 3-way gains: UK +28%, APD +43%. Pairs with an O patient and a non-O donor are the structural losers.

### Cited Findings
- Roth, Sönmez & Ünver simulations (OPTN/SRTR parameters, 500 populations), average patients matched. Columns: 2-way / up to 3-way / up to 4-way / unrestricted.

  | Pairs (n) | 2-way | up to 3-way | up to 4-way | unrestricted |
  |---|---|---|---|---|
  | 25 | 8.86 | 11.272 | 11.824 | 11.992 |
  | 50 | 21.792 | 27.266 | 27.986 | 28.09 |
  | 100 | 49.708 | 59.714 | 60.354 | 60.39 |

  "two-way exchanges account for most of the potential gains from exchange (74%, 78%, 82% for population sizes of 25, 50, and 100 pairs respectively)… three-way exchanges account for a large share of the remaining potential gains (77%, 87%, 94%…)". At n = 100, 485 of 500 populations reached the maximum using exchanges of at most 4 pairs. — [Roth, Sönmez & Ünver, NBER WP 11402 (2005), Table 2](https://www.nber.org/system/files/working_papers/w11402/w11402.pdf). Published as "Efficient Kidney Exchange: Coincidence of Wants in Markets with Compatibility-Based Preferences", *American Economic Review* 97(3) (2007) 828–851. The published tables were not checked against the working paper.
- Their Proposition 2 gives the marginal effect of 3-ways, in "patient-donor" blood type notation, where "A-O" is a type-A patient with a type-O donor:
  `#(A-A) + #(B-B) + #(O-O) + #(AB-AB) − 2(⌊#(A-A)/2⌋ + ⌊#(B-B)/2⌋ + ⌊#(O-O)/2⌋ + ⌊#(AB-AB)/2⌋) + #(AB-O) + min{#(A-B) − #(B-A), #(B-O) + #(AB-A)}`.
  The first part means one extra patient for each same-blood-type group with an odd count. "For large patient populations, the second line, that is the aggregate frequency of types AB-O, B-O and AB-A, account for essentially all gains from three-way exchanges… In small populations the first term… might account for a substantial part of the gains." — [Roth, Sönmez & Ünver 2005](https://www.nber.org/system/files/working_papers/w11402/w11402.pdf)
- About 60% of incompatible pairs can benefit, and those who cannot are "primarily O blood type patients with A or B donors". "the efficient utilization of O donors often requires three-way exchanges". — [Roth, Sönmez & Ünver 2005](https://www.nber.org/system/files/working_papers/w11402/w11402.pdf)
- Saidman et al.: at n = 25, 61% of matched patients were in 3-ways; at n = 100, 49%. "As the population size increased the percentage of patients who could be helped by two-way exchanges increased, and as a result the benefit from larger exchanges declined slightly." O donors make up only 23% of incompatible pairs, while O patients make up 59%. High-PRA patients with O donors: 36% chance of being matched with 2-way only versus 51% with 3-way (n = 25), and 69% versus 91% (n = 100). — [Saidman et al. 2006](https://stanford.edu/~alroth/papers/SaidmanRothSonmezUnverDelmonico.Transplantation.2006.pdf)
- Real UK runs (18 runs, 2008–2012): 2-cycles only, 192 transplants; 2+3-cycles (effective-2 first), 246 (**+28%**); adding 4-cycles, 265 (+7.7% more, a lower bound). The authors explain why this contradicts Roth et al.'s small 4-way gain: "NLDKSS datasets are sparser than those generated by the Saidman dataset generator". — [Manlove & O'Malley 2014, Table 4](https://eprints.gla.ac.uk/99667/)
- Real APD data, maximum allocation by cycle cap k (historical set of 361 pairs): k=2: 118; k=3: 169 (**+43%**); k=4: 189; k=5: 191; k=∞: 193. APD pools had 52–66% high-PRA patients, against 9.81% in UNOS waitlist-based simulations. "if each patient is tested and found incompatible with 5 potential donors the pool will contain approximately 58% highly sensitized patients." — [Ashlagi, Gamarnik, Rees & Roth, "The need for (long) chains in kidney exchange", NBER WP 18202 (2012)](https://www.nber.org/system/files/working_papers/w18202/w18202.pdf)
- "for sufficiently large pools… (almost) efficient kidney exchange can be achieved by using at most 3-way cycles… [but] large cycles of exchange or long chains can significantly increase efficiency when the opportunities for exchange are sparse." — [Ashlagi et al. 2012](https://www.nber.org/system/files/working_papers/w18202/w18202.pdf)
- Under-demanded pairs in real data. UK, 2020–2024, share transplanted: O-patient/A-donor 30% (103/343), O-patient/B-donor 34%, O/O 53%, A-patient/O-donor 63%. — [NHSBT 2023/24, Table 4.4](https://nhsbtdbe.blob.core.windows.net/umbraco-assets-corp/34297/nhsbt-living-donor-kidney-transplantation-report-2324.pdf). Canada: 56% of registered candidates are type O, but only 44% of KPD recipients. — [CBS KPD report](https://profedu.blood.ca/sites/default/files/kpd-eng_2018.pdf). IKDRC: the patients left waiting were O-group. — [Kute et al. 2017](https://www.frontierspartnerships.org/articles/10.1111/tri.12956/pdf)

### Inferences
- **Why DonorBridge gets only +10.7% at p = 1, against +20% in Saidman/RSU and +28–43% in real pools:**
  1. A flat 0.89 tissue chance makes the graph very dense, so 2-cycles are plentiful.
  2. Only 11% of blood-compatible pairs enter the pool. That starves it of over-demanded pairs (A-O, B-O, AB-O, AB-A), which by RSU Proposition 2 are the main fuel for 3-way gains.
  3. India really does have few sensitised pairs (6%), so point 2 may be realistic for India. Point 1 is not: real UK compatibility is far below 0.89 (Q7).
  The earlier prototype with Saidman PRA bands gave +21%. My PRA run with India's ABO mix gave +25.9% at p = 1 and p* ≈ 0.72 (Q3). Both are consistent with this explanation.
- Pool size: the marginal value of 3-ways falls slowly as n grows, from 27% at n = 25 to 20% at n = 100 in RSU. A national NOTTO pool would therefore make 3-ways *relatively* less necessary than single-centre pools, but still worthwhile. A pool-size sweep (n = 25, 50, 100, 200) is cheap and directly policy-relevant (Upgrade 4).
- With India's ABO mix, A-B and B-A pairs are equally likely in expectation, since patient and donor groups are drawn from the same distribution. So the min{…} term in RSU depends on random imbalance and on how many over-demanded pairs enter.

### Gaps
- I did not fetch Ashlagi & Roth's "Free riding and participation in large scale, multi-hospital kidney exchange" (Theoretical Economics 2014). Large-pool asymptotics for 3-cycles therefore rest on the RSU and Ashlagi et al. 2012 statements above.

---

## Q6. Chains, and whether India permits non-directed donation

### Takeaway
Chains started by altruistic donors now provide most exchange transplants in the UK (64%), Canada (59%) and the APD (69%). They tolerate failure better, because a broken chain still delivers the transplants before the break: E = p + p² + … + p^L. India's exchange cohort has no altruistic or deceased donors. THOTA allows unrelated donation only "by reason of affection or attachment", with Authorisation Committee approval, so chains are essentially unavailable in India today.

### Cited Findings
- UK 2020–2024: 215 + 211 = 426 of 670 matching-run transplants (64%) were in 2- or 3-transplant chains. — [NHSBT 2023/24, Table 4.5](https://nhsbtdbe.blob.core.windows.net/umbraco-assets-corp/34297/nhsbt-living-donor-kidney-transplantation-report-2324.pdf)
- Canada: 393 of 664 (59%) from domino chains started by NDADs. Chains can be repaired by substitution, truncation or splitting. 34% of chains were repaired rather than collapsed in 2016–2018. — [CBS KPD report](https://profedu.blood.ca/sites/default/files/kpd-eng_2018.pdf)
- APD: chain segments started by non-directed donors produced 69% of transplants, "because partially completed chains could still yield transplants". Cycles, by contrast, "were always fully retracted if one transplant failed". — [Fumo et al. 2015](https://pmc.ncbi.nlm.nih.gov/articles/PMC5551043)
- Chain arc at position k is worth p^k (failure-aware PICEF). — [arXiv:1606.01623](https://arxiv.org/pdf/1606.01623)
- Long chains "benefit highly sensitized patients without harming low-sensitized patients". — [Ashlagi et al. 2012](https://www.nber.org/system/files/working_papers/w18202/w18202.pdf)
- India: "The living donors were near-related donors without altruistic and deceased donors." — [Kute et al. 2025](https://doi.org/10.1016/j.lansea.2025.100597)
- THOTA §9(3): a donor who is not a "near relative" may donate "by reason of affection or attachment towards the recipient or for any other special reasons", with Authorisation Committee approval. Swap donation under §9(3A) is between near-relative pairs. — [Delhi High Court judgment (2026), quoting the Act](https://delhihighcourt.nic.in/app/showFileJudgment/59626052026CW74732026_123111.pdf). Kerala's 2018 order: "the donation of organs shall be permissible only from near relatives of the swap recipients." — same judgment.
- **New in 2026, from a search snippet only, not fetched:** an India Forum article reports that in February 2026 a Bengaluru doctor became Karnataka's first anonymous kidney donor, after the hospital authorisation committee repeatedly deferred or rejected her and she went to court. — [The India Forum](https://www.theindiaforum.in/health/indias-organ-donation-system-fails-its-own-ideals). *Unverified; read before citing.*

### Inferences
- For India the honest scope is cycles only, which is DonorBridge's current scope. One slide line suffices: "chains, which deliver about 60% of UK/Canadian exchange transplants, need altruistic donors that Indian practice does not yet use". A what-if chain value is a one-line formula (Upgrade 8).
- Chains fail more gracefully than cycles: with L = 3 and p = 0.8, a chain gives 0.8 + 0.64 + 0.512 = 1.95 expected transplants, against 3p³ = 1.54 for a 3-cycle.

### Gaps
- I found no source on deceased-donor-initiated chains in India. Searches returned nothing, so whether any have been done is unknown.
- I could not open the THOTA Rules 2014 text directly. The legal summary relies on the Delhi High Court's quotations.

---

## Q7. Pool generators and benchmarks a student team can use

### Takeaway
The Saidman generator is the standard and is easy to code: 3 PRA bands with positive-crossmatch chances of 5/45/90%, plus a spousal rule. Its published 2-way/3-way numbers make a ready-made validation target: 8.86/11.272 at 25 pairs and 49.768/59.78 at 100. It produces graphs that are too dense compared with real UK data (about 25% against 10% density). A Delorme et al. regression on UK data, P(compatible) = 0.58 − 0.55·cPRA/100, is a one-line, more realistic alternative. Glasgow's CC BY 4.0 instances, PrefLib's 310 Saidman instances and kep_solver (Python) are the off-the-shelf benchmarks.

### Cited Findings
**Saidman et al. 2006 exact parameters** — [Transplantation 81(5):773–782, doi:10.1097/01.tp.0000195775.77081.25](https://stanford.edu/~alroth/papers/SaidmanRothSonmezUnverDelmonico.Transplantation.2006.pdf)
- Patient blood type (Table 5): O 48.14%, A 33.73%, B 14.28%, AB 3.85%. Patient sex: female 40.90%, male 59.10%. Unrelated living donors: spouse 48.97%, other 51.03%. PRA: low 70.19%, medium 20.00%, high 9.81%.
- Crossmatch rule: "Each low PRA patient (PRA <10%) has a positive crossmatch probability of 5% with a random donor; Each medium PRA patient (10-80%)… 45%; Each high PRA patient (>80%)… 90%."
- Spousal rule: the positive crossmatch probability "between female patients and their husbands is approximately 33%, compared to approximately 11% between random pairs". They model the negative-crossmatch probability for wife-patient and husband-donor as 75% of normal, i.e. PRA* = 100 − 0.75(100 − PRA).
- A pair is kept only if blood-type incompatible or crossmatch-positive. On average 48 (198) generated pairs were needed to get 25 (100) incompatible pairs. 500 Monte Carlo populations were run.
- Results (Table 6), patients matched (standard error):
  - n = 25: 2-way 8.86 (3.49); 2+3-way 11.272 (4.00); unrestricted 11.992 (3.95).
  - n = 100: 2-way 49.768 (7.36); 2+3-way 59.78 (7.45); unrestricted 60.456 (7.30).
  - That is +27.2% (n = 25) and +20.1% (n = 100) from allowing 3-ways.
  - Table 7, a second model with family donors: n = 25: 9.28 / 12.178 / 13.346; n = 100: 54.188 / 66.626 / 67.306.
- Real local data, 45 patients and 68 donor-patient pairs: maximum 8 patients with 2-way, 11 with 2+3-way.
- "An incompatible crossmatch… in cases of three-way exchanges may prevent three transplants from being performed. A priority should be to minimize the number of potentially compatible donors who may be identified but later determined to be incompatible by crossmatch."

**Delorme et al. 2022, the improved generator** — [Computers & OR 141 (2022) 105707, open access](https://eprints.gla.ac.uk/263124/)
- Saidman-generated instances have "substantially more edges than present within the UKLKSS data", and their maximum transplant sets are significantly larger. PrefLib instances have "a very large graph density (around 25%)", while UK instances "seem to indicate that graph densities are usually smaller (around 10%)". Compared against 32 real UK instances, January 2012 to October 2019.
- Fitted on UK data: **P(Compat.) = 0.58 − 0.55 × cPRA/100**, a linear least-squares fit weighted by the cPRA distribution. Recipients with cPRA 0 are compatible with only about 58% of blood-group-compatible donors, and recipients with cPRA 100 with about 1%.
- Three changes to Saidman: "SplitPRA" (cPRA distribution depends on whether the paired donor is blood-compatible; t-test p ≈ 1.79×10⁻⁷), "CalcXMatch"/"BandXMatch" (compatibility from the regression above, or from per-band regressions over [0,50), [50,95), 95, 96, 97, 98, 99, 100), and a separate compatibility distribution for cPRA-0 recipients.
- Instances: [Glasgow research data 1213, DOI 10.5525/gla.researchdata.1213, CC BY 4.0, ImprovedInstanceGeneration-Instances.zip (118 MB)](https://researchdata.gla.ac.uk/1213/). The landing page does not state instance counts or formats; check the README.

**Other benchmarks and tools**
- PrefLib "Kidney Data (00036)": 310 Saidman-generated instances donated by J. Dickerson, at 16 to 2,048 patients with 0/5/10/15% altruists, in .wmd plus .dat files with blood types. — [PrefLib 00036](https://preflib.github.io/PrefLib-Jekyll/dataset/00036) (search snippet). The 310 count is confirmed by [arXiv:2504.04091](https://arxiv.org/pdf/2504.04091).
- kep_solver (W. Pettersson, Glasgow): a Python package for compatibility graphs, cycle and chain enumeration, configurable *hierarchies* of objectives, a cycle-and-chain IP solved via PuLP, and "random entity generators, ranging from blood group generators to complete instance generators… configured with an appropriate distribution based on examination of real-world instances". Its README example sets `maxCycleLength=3, maxChainLength=2`. — [Pettersson, JOSS 7(80) 4881 (2022)](https://doi.org/10.21105/joss.04881); [PyPI](https://pypi.org/project/kep-solver/); docs at https://kep-solver.readthedocs.io. *The repo's own plan notes kep_solver breaks with PuLP 4.x and works with 2.9.0.*
- Further resources listed in the 2025 survey: a UK-calibrated static generator web app (https://wpettersson.github.io/kidney-webapp), Trimble's hierarchical-objective toolkit (https://www.dcs.gla.ac.uk/~jamest/weighted-toolkit), the ENCKEP dynamic simulator, Nau et al. (2024) open-source Python Saidman generator with NDDs, and the survey's C++ ILP model repository (https://optimalmatching.com/kep-survey-2025). — [Barkel et al. 2025](https://arxiv.org/pdf/2504.04091)

### Inferences
- Cheapest credible validation: run DonorBridge's generator with Saidman's US parameters at n = 25 and n = 100, then compare with 8.86/11.272 and 49.768/59.78. The original prototype got 48.5/58.2 at n = 100, within about 1 standard error of the mean. Report that on a slide as "our engine reproduces a published benchmark".
- The Delorme formula gives a realistic *arc density* in one line, without immunology, and is a better fit than the flat 0.89. See Upgrade 2.

### Gaps
- The Glasgow README contents (number of instances, sizes, format) were not read.

---

## Q8. Algorithms: why 3-cycles make it NP-hard, and which methods are explainable to beginners

### Takeaway
With only 2-way swaps, the problem is a maximum matching, solvable fast and exactly (Edmonds' blossom algorithm; the UK uses it as a first step). Allowing 3-way rings turns it into a "pack disjoint triangles" problem, which is NP-hard by reduction from 3-dimensional matching (Abraham, Blum & Sandholm 2007) and even hard to approximate (Biró, Manlove & Rizzi 2009). DonorBridge's ILP is the classic "cycle formulation", which is the standard and the easiest to explain.

### Cited Findings
- "The market clearing problem with short cycles is NP-complete… we reduce from 3D-Matching." The cycle formulation (one 0/1 variable per cycle) became unmanageable in memory for large pools: "CPLEX… runs out of memory on five of the ten 900-[patient]" instances. Their column-generation solver cleared markets "with over 10,000 patients". — [Abraham, Blum & Sandholm, EC 2007](https://home.ttic.edu/~avrim/Papers/ec150abraham.pdf)
- The 2-cycles-only problem is solvable "in polynomial time… by reducing to a maximum matching problem in a general graph". It is NP-hard "when cycles containing at most K RDPs are permitted, for any K ≥ 3, even if there are no NDDs". With *unbounded* cycles it is polynomial again (bipartite matching). Biró et al. (2009) showed the problem cannot be approximated within some constant factor in polynomial time. Set-packing approximations give (3/2 + ε) for cycle limit 3. — [Barkel et al. 2025](https://arxiv.org/pdf/2504.04091)
- PICEF (Position-Indexed Chain-Edge Formulation): chains are modelled by arc-position variables and cycles by cycle variables. It is a compact formulation that handles long chains with "a single call to a black box IP solver", and it supports failure-aware weights (p^k for the arc at chain position k). — [Dickerson et al. 2016, arXiv:1606.01623](https://arxiv.org/pdf/1606.01623)
- In practice: "The UK KEP uses Edmonds' algorithm as a first step, to maximise the number of pairwise exchanges"; "The Spanish KEP employs a polynomial-time, yet heuristic solution method that searches for cycles of length two and three… [using] Edmonds' algorithm"; Poland uses an arc formulation with iterative cutting of too-long cycles. — [Biró et al. EJOR 2021](https://repub.eur.nl/pub/119804/REPUB_119804-OA.pdf)
- UK hierarchical objectives can be solved by "assigning weights of successively decreasing orders of magnitude" in a single IP, as an alternative to iterating. — [Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/)
- A 2025 benchmark tested 49 methods on 4,320 UK-like instances. — [Barkel et al. 2025](https://arxiv.org/pdf/2504.04091)

### Inferences
- **Plain-language explanation for the talk.** With 2-way swaps you pick *pairs of families*, like seating people two to a table. A clever trick (augmenting paths, or "blossoms") always finds the best seating quickly. With 3-way rings you pick *triples*, like seating people at tables of three where only certain trios get along. Puzzles of the form "cover everyone with compatible triples" (3D matching) are among the classic hard problems: nobody knows a method much better than trying combinations. That is why DonorBridge uses an ILP solver for 100 families, and branch-and-bound or exact search only for small pools.
- The cycle formulation used by `ilp.py` is exactly what the UK used in production, via COIN-Cbc and solving each run in under a second ([Manlove & O'Malley 2014](https://eprints.gla.ac.uk/99667/)). PICEF and branch-and-price matter only for long chains or very large pools, which India does not have.

### Gaps
- Biró, Manlove & Rizzi (2009, Discrete Mathematics, Algorithms and Applications) was not read directly. The APX-hardness claim comes via the 2025 survey.

---

## Q9. Fairness: highly sensitised patients and group O, and the price of fairness

### Takeaway
Pure transplant-maximising leaves O patients with non-O donors, and highly sensitised patients, behind. Programmes add priority weights for them: Spain adds 30 points, and Canada gives extra points to patients with cPRA ≥ 95%. Dickerson et al. found that strictly prioritising highly sensitised patients cost 2.8% of the objective on average across 73 UNOS runs, but up to 19% (and 33% of match size) in bad runs, and more when failure rates vary. In India the fairness gap that matters most is O patients and women: 82% of recipients are male and 80% of donors female.

### Cited Findings
- "roughly 60% of the UNOS nationwide kidney exchange is highly-sensitized". The theoretical price of fairness (PoF) in the standard model is small: "a bound of POF ≲ 1.5%" using the US blood-type mix. On 73 real UNOS runs, the strict lexicographic rule (maximise highly sensitised pairs first) cost on average 2.76% of the objective (max 19.04%) and 4.09% of match size (max 33.33%, i.e. up to 4 transplants). "increasing the variability in failure rates increases the price of fairness… in the BIMODAL model, some runs have a nearly 100% loss in efficiency". The weighted rule multiplies the weight of edges into highly sensitised patients by (1 + β). — [Dickerson, Procaccia & Sandholm, "Price of Fairness in Kidney Exchange", AAMAS 2014](https://procaccia.info/wp-content/uploads/2020/03/pof.pdf)
- A follow-up hybrid rule (McElfresh & Dickerson, AAAI) bounds the loss, and chains lower the PoF. — [AAAI paper](https://ojs.aaai.org/index.php/AAAI/article/view/11436/11295) (search snippet only)
- Programme rules: Spain "prioritises highly sensitised patients by adding 30 points to the weight of a cycle for each donor with less than a 26% chance of finding a compatible donor". Highly sensitised recipients are prioritised in Poland, Spain and the UK. Blood-type-O recipients are prioritised in Poland. Low matching probability is prioritised in Belgium, the Netherlands, Poland, Portugal, Spain and Sweden. — [Biró et al. EJOR 2021](https://repub.eur.nl/pub/119804/REPUB_119804-OA.pdf). Canada: "matches of donors to highly sensitized candidates are provided extra points"; 30% of KPD patients have cPRA ≥ 95%. — [CBS KPD report](https://profedu.blood.ca/sites/default/files/kpd-eng_2018.pdf)
- Failure-aware matching can hurt the highly sensitised. Dickerson et al. extended it "to a dynamic setting that yields better outcomes for such recipients". Equal arc probabilities are one defence. — [Barkel et al. 2025](https://arxiv.org/pdf/2504.04091); [arXiv:1606.01623](https://arxiv.org/pdf/1606.01623)
- India: KE recipients 82% male (1,504), donors 80% female (1,469). — [Kute et al. 2025](https://doi.org/10.1016/j.lansea.2025.100597). IKDRC: donors 236 female / 64 male; 192 of 300 donors were spouses. — [Kute et al. 2017](https://www.frontierspartnerships.org/articles/10.1111/tri.12956/pdf)

### Inferences
- Saidman's spousal rule (a *wife* patient sensitised against her *husband* donor) rarely applies in India, where wives mostly donate to husbands. So the US "female sensitisation" story is weaker for Indian pools. The Indian gender gap is about who *enters* the pool, which matches the original plan's fallback framing.
- The failure-aware objective tends to drop rings involving hard-to-match patients when their arcs are riskier. Since DonorBridge uses one p for everyone, it avoids this, which is worth stating as a design choice with Dickerson's ethical argument.

### Gaps
- No Indian programme's priority weights were found, beyond IKDRC's list of "bonus" criteria (sensitised, paediatric, similar donor age, dialysis time, waiting time, proximity, HLA match) without numeric values ([Kute et al. 2017](https://www.frontierspartnerships.org/articles/10.1111/tri.12956/pdf)).

---

## Q10. Ranked upgrades a beginner-level Python team can implement (targeted changes, not a rebuild)

### Takeaway
Do Upgrade 1 (back-arc value) and Upgrade 3 (a realistic p band on the chart) first. Together they turn the headline from "p* ≈ 0.82" into a sharper and better-defended claim: "Without back-ups, 3-ways stop paying below p ≈ 0.82, which is inside the 0.75–0.90 range real programmes achieve. With UK-style back-up 2-ways they pay at every p we tried." Upgrade 2 (realistic arc density) is the most important *validity* fix.

### Cited Findings
(The sources for each formula are cited in Q1–Q9 above.)

### Inferences

**1. Back-arc ("UK-style back-up") value for 3-rings. Highest impact, about 20 lines.**
- Add to `rings.py`: `count_back_arcs(ring, arrows)`. For ring (a, b, c), count how many of (b, a), (c, b), (a, c) are in `arrows`. Then add `ring_value_with_backup(ring, p, arrows)`:
  - 2-ring: `2 * p ** 2`
  - 3-ring with k back-arcs: `3 * p ** 3 + 2 * (1 - (1 - p ** 2) ** k - p ** 3 * (1 - (1 - p) ** k))`
  - Sanity values at p = 0.82: k = 0 → 1.654; k = 1 → 2.095; k = 2 → 2.373; 2-ring → 1.345.
- Let `IlpSolver.solve(rings, p, arrows=None)` take an optional `arrows`, using the backup value when it is given. Add a 4th column in `sweep.py`. The default `None` keeps existing checks green. Do not edit `simple_plan/checks/`.
- Expected result, from my run on the team's own pools: gain +10.7% / +17.5% / +19.5% / +30.8% at p = 1.0 / 0.85 / 0.80 / 0.50. Also state the cost: k extra crossmatches per 3-way.
- Optional vertex-failure version (pair stays in with probability q): `3*q**3*p**3 + 2*(q**2*p**2 - q**3*p**4)` for k = 1.

**2. Realistic arc density, replacing the flat 0.89. Highest validity impact, about 15 lines in `pool.py`.**
- Option A (Saidman): give each patient a PRA band (low 0.7019 / medium 0.20 / high 0.0981) with positive-crossmatch chance 0.05 / 0.45 / 0.90. An arrow into patient j exists if blood-compatible and `rng.random() >= positive_chance[j]`. A pair joins if ABO-incompatible or its own crossmatch is positive.
- Option B (Delorme, UK-fitted): draw a cPRA, then compatible with probability `0.58 - 0.55 * cpra / 100`.
- Either gives a sparser graph, a bigger 3-way gain at p = 1, and fewer back-arcs. The prototype got +21%. My Option A run with India ABO got +25.9% at p = 1, p* ≈ 0.72 without recourse, and 22.9% arc density.
- Keep `TISSUE_PASS_CHANCE` as a named fallback so the checks still pass. Choose or tune the PRA shares for India: Kute et al. 2025 give only 6% of pairs joining for sensitisation.

**3. Put the real-world p band on the chart. About 5 lines.**
- Shade p from 0.75 to 0.90 with `plt.axvspan(0.75, 0.90, alpha=0.15)`, labelled "UK/Canada implied range".
- Mark the UK pairwise-implied p ≈ 0.87 (42/56 proceeded) and the 3-way-implied p ≈ 0.77 (30/65). Mark UNOS/APD p ≈ 0.3–0.5 as "hard-to-match US pools".
- Message: p* ≈ 0.82 is inside the realistic band, so the answer depends on lab quality and recourse.

**4. Pool-size sweep. About 10 lines in `main.py`.**
- Loop n in [25, 50, 100, 200] and print gain at p = 1 and p*.
- Literature target: about +27% at n = 25 falling to about +20% at n = 100 (Saidman/RSU).
- Policy hook: single-centre (small) pools versus NOTTO's national pool (August 2026, per the repo plan).

**5. Bimodal or PRA-dependent p. About 10 lines.**
- Give each arc its own success chance, e.g. 0.9 into low-PRA patients and 0.5 into high-PRA patients, or Dickerson's bimodal 25% of arcs ~U[0.8, 1.0] success and 75% ~U[0.0, 0.2].
- Ring value becomes the product of its arc chances times k.
- Dickerson found the failure-aware advantage grows with this variance (+18.4% constant, up to +28.5% at σ = 0.2).

**6. Validation slide against Saidman's table. No new model code.**
- Run with US ABO (O 48.14 / A 33.73 / B 14.28 / AB 3.85) and Saidman PRA at n = 25 and 100, at p = 1.
- Targets: 8.86 → 11.272 and 49.768 → 59.78 (±1 standard error: 3.49/4.00 and 7.36/7.45).

**7. UK hierarchical objective as one weighted ILP. About 10 lines.**
- Weight = `1_000_000 * is_effective_two_way + 1_000 * size - 10 * is_three_cycle + back_arcs`, where effective 2-way means a 2-ring or a 3-ring with k ≥ 1.
- Compare its expected transplants (scored with Upgrade 1's formula) against the failure-aware plan. This shows a "rule-based" policy (UK) beside a "probability-based" one (Dickerson).

**8. Chain what-if. About 5 lines, as a slide-only extra.**
- A chain of L transplants is worth `p + p**2 + ... + p**L` (a plain loop).
- State that Indian law and practice currently exclude altruist-started chains: Kute 2025 reports "without altruistic and deceased donors", and the Feb 2026 first anonymous donor in Karnataka needed court action.

**9. Fairness price. About 10 lines.**
- Multiply the value of rings containing an O patient with a non-O donor (or a high-PRA patient) by (1 + β), for β in {0, 0.5, 1}.
- Report the O-patient match rate against total expected transplants, i.e. the price of fairness. Literature anchor: average 2.8%, worst 19% on UNOS.

**10. Wording fixes for the deck. No code.**
- The 2/3 threshold is Dickerson et al.'s "f < 1/3" boundary.
- The cycle cap of 3 is about simultaneous surgery (6 theatres).
- UK conversion is about 70% (2020–2024).
- The Delhi High Court (26 May 2026) held that swaps are not limited to 2 pairs, and Karnataka issued multi-pair guidelines on 4 April 2026.

### Gaps
- Upgrade 1's effect was checked on two generators: flat 0.89 (density about 89% of blood-compatible pairs) and Saidman PRA (density 23%). It has *not* been checked at UK-like density (about 10%, e.g. via the Delorme formula). That is the main remaining open number, and the team should run it before presenting the recourse result as robust.
- Both scratch experiments used 20 pools per setting. Expect about ±1–2 percentage points of noise in the gains.
- Whether Indian centres would crossmatch back-arcs and run the embedded 2-way is unknown. It is a policy assumption the deck should state.
