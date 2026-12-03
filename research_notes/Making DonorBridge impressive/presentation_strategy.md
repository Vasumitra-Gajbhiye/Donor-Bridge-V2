# Presentation strategy: winning DonorBridge's 10-minute talk and documentation evaluation

Scope: rubric-by-rubric evidence plan, the course's own problem-solving method, git evidence for "decomposition before code", talk and demo best practice, judging criteria, AI-usage disclosure, responsible medical framing, and ready-to-use drafts (run sheet, slide list, demo choreography, top-15 Q&A, AI section, submission checklist).

Method note: repo facts come from reading the files and running read-only commands (`git log`, `gh pr list`, and short Python runs with bytecode writing switched off). No repo file was changed. Course facts come from the markdown and code comments of the course notebooks (read-only). External guidance comes from web search and fetch. Several sites refused automated fetches (403: ACM SRC submissions page, INFORMS, JetBrains, Salford). For those I used the search-result text and say so. Repo links below are relative to this notes file (`../../` is the repo root).

---

## 1. The rubric: how should each criterion be evidenced for this project?

### Takeaway
The rubric is a checklist of six things that "your presentation must explain", plus a separate "submit full code and documentation". Evaluators are told the constraints are "deliberately incomplete" and that stating assumptions "is part of what you're being evaluated on". The safest way to win is to make each criterion visibly tickable, in rubric order, with one strong artefact per criterion from the repo. DonorBridge already has an unusually strong artefact for each one.

### Cited Findings
- Format: "10-minute presentation slot (Last 2 sessions of the term)". "After presenting, the team should submit full code and documentation for evaluation." A frontend is optional: "a command-line program or a notebook-based demo is also acceptable." — [ATP-PresentationRequirements.pdf](../../ATP-PresentationRequirements.pdf)
- The six criteria, verbatim. (1) "Problem Statement - Explain the problem in your own words." (2) "Assumptions - What did you decide to exclude or simplify to make the problem solvable in the time you had?" (3) "Decomposition - Show your pseudocode or flowchart, done before you started coding." (4) "Choice of Algorithm & Justification - What did you use, and why this over an alternative?" (5) "Demo - Run your application on at least 2 normal cases and 1 edge case." (6) "AI Usage - Discuss where and how you used AI (If any)." — [ATP-PresentationRequirements.pdf](../../ATP-PresentationRequirements.pdf)
- "The constraints listed are deliberately incomplete. Thinking through what else might realistically happen in this scenario and stating your assumptions clearly is part of what you're being evaluated on." "The constraints given are fixed, everything else about the problem is for your team to define and justify." — [ATP-PresentationRequirements.pdf](../../ATP-PresentationRequirements.pdf)
- The PDF lists six fictitious problem statements (NimbusDesk, GreenCart, SecurePay, SwiftDrop, MentorMatch, CampusEvents). DonorBridge is not one of them; the team chose its own question. Problem 5 (MentorMatch: pairing two groups under capacity and a compatibility rule) is the closest structural cousin. — [ATP-PresentationRequirements.pdf](../../ATP-PresentationRequirements.pdf)
- Repo artefacts that map to the criteria:
  - (1) The one-question framing: "At what final-test success rate (p) do 3-way swaps stop being worth it? (Worth it = at least 5% more transplants than 2-way only.)" — [SimplePlan.md](../../SimplePlan.md)
  - (2) Fixed assumptions: "rings up to 3 families, every test passes with the same probability p, and only blood group plus one fixed random tissue-pass chance decide compatibility". There is also a long "Deferred (not now)" list (altruist chains, 4-rings, fairness and gender, regional pools, night-before re-solve, and more). — [SimplePlan.md](../../SimplePlan.md)
  - (2) The original plan has a "Decisions to lock in week 1" table: Decision | Our default | Alternative | How we test whether it matters. It covers ring length, uniform p, sensitisation by sex, objective, one pool vs many, and altruists. — [docs/original_plan.md](../../docs/original_plan.md)
  - (3) The 5-step decomposition (make pool → draw arrows → find rings → pick rings → sweep p). — [SimplePlan.md](../../SimplePlan.md)
  - (3) Per-function pseudocode plus a 6-family worked example with expected answers: p = 1.0, Greedy (2,3,4) gives 3 and Exact (1,4)+(2,5,3) gives 5; p = 0.6, two swaps are worth 1.44 against 1.37 for the count plan. — [simple_plan/INSTRUCTIONS.md](../../simple_plan/INSTRUCTIONS.md)
  - (4) Greedy, hand-written exact (take/skip recursion with a bound), and ILP, all sharing one `solve(rings, p)` method. The ILP is used for the 100-family runs and the exact solver proves the ILP right. — [SimplePlan.md](../../SimplePlan.md), [kidney_swap/exact.py](../../kidney_swap/exact.py), [kidney_swap/ilp.py](../../kidney_swap/ilp.py)
  - (4) Correctness: `compare(100, 10)` checks Exact against ILP on 100 random 10-family pools at p = 1.0 and 0.7. Saved result: `"mismatches": 0`. — [kidney_swap/compare_solvers.py](../../kidney_swap/compare_solvers.py), [web/data/results.js](../../web/data/results.js)
  - (5) `demo.py` (the 6-family worked example, printed for a projector). The web app has Demo, Lab (any pool size 4–24, seed, and p slider), Sweep and Proof views. — [kidney_swap/demo.py](../../kidney_swap/demo.py), [web/README.md](../../web/README.md), [web/index.html](../../web/index.html)
  - (6) No AI log exists yet. SimplePlan lists it as an open choice: "Keep one short `AI_LOG.md` if the course rubric needs it." The original plan promised "`AI_LOG.md`: each prompt, what we kept, what we corrected". — [SimplePlan.md](../../SimplePlan.md), [docs/original_plan.md](../../docs/original_plan.md)
- Headline numbers. Saved run: 100 families × 20 pools, ILP. p* = 0.8226 (the 3-way gain falls below 5%). The sweep took 140 s.

  | p | 2-way | 3-way by count | 3-way by expected | gain (count) | gain (expected) |
  | --- | --- | --- | --- | --- | --- |
  | 1.0 | 43.50 | 48.15 | 48.15 | +10.7% | +10.7% |
  | 0.9 | 35.24 | 36.68 | 37.87 | +4.1% | +7.5% |
  | 0.8 | 27.84 | 27.15 | 29.03 | −2.5% | +4.3% |
  | 0.7 | 21.32 | 19.38 | 21.54 | −9.1% | +1.1% |
  | 0.6 | 15.66 | 13.21 | 15.66 | −15.7% | 0.0% |
  | 0.5 | 10.88 | 8.46 | 10.88 | −22.2% | 0.0% |

  — [web/data/results.js](../../web/data/results.js)
- Interpolating the count-gain column between p = 0.9 (+4.10%) and p = 0.8 (−2.48%) puts the zero crossing at p ≈ 0.84. Below that, the count-picked 3-way plan is worse than allowing only 2-way swaps. — computed from [web/data/results.js](../../web/data/results.js)

### Inferences
- Signpost the rubric literally. Put a small "1 2 3 4 5 6" tracker in the corner of every slide, with the current criterion highlighted, and say it out loud ("Criterion 3, decomposition"). Evaluators with a checklist reward talks that make ticking easy. This costs about 2 seconds per section.
- Evidence plan per criterion:
  - (1) Problem. Use your own words plus input → output → measure, in the course's "Step 1: Understand" format. Input: a pool of patient–donor families and a pass chance p. Output: a set of non-overlapping rings. Measure: expected transplants.
  - (2) Assumptions. Use a 4-column "assumptions register" (assumption | why we made it | which way it likely biases the answer | how we'd relax it). The rubric's "deliberately incomplete" line means this slide is graded on its own merit, not as filler. Include at least one assumption the team tested, not just stated. For example, the prototype (sensitisation-calibrated generator) and V2 (single tissue chance) both show the count-picked plan falling below 2-way only: at p ≈ 0.76 in the prototype and p ≈ 0.84 in V2 (see Q&A 8).
  - (3) Decomposition. Show the flowchart, the pseudocode, and the git timestamps proving they came first (Section 3).
  - (4) Algorithm. Present a ladder: brute force first, then greedy, then exact, then ILP. Use a small comparison table (optimal? speed? role) and the one-line reason: "greedy is fast but wrong 3 vs 5; exact is right but explodes; the ILP is right and fast, and we don't trust it until our own exact solver agrees 100/100."
  - (5) Demo. Label the three cases on screen as "Normal case 1 / Normal case 2 / Edge case" (Section 10).
  - (6) AI. Give a specific, honest section with a verification story (Section 6).
- The single biggest documentation gap is criterion 6: there is no `AI_LOG.md` or AI statement in the repo. Write it before submission.
- The second gap is a single "design file" that gathers problem statement, assumptions register, dated flowchart/pseudocode and algorithm justification. The original plan promised one; today the content is spread across SimplePlan.md, INSTRUCTIONS.md and original_plan.md. A `docs/DESIGN.md` that links them, ordered by the six criteria, would make the documentation evaluation easy.

### Gaps
- The PDF gives no weights or marks per criterion, and no documentation rubric. Ask the instructor or TA whether "documentation" has its own marking scheme and whether a notebook or report format is expected.
- It is unclear whether choosing an open problem rather than one of the six statements is explicitly allowed or merely tolerated. The team should confirm (or already has); if asked, frame the project as "a pairing problem like MentorMatch, but with cycles and failure risk".

---

## 2. Following the professor's own method and vocabulary

### Takeaway
The course teaches a fixed six-step routine: Understand → Decompose → Pseudocode → Approach (brute force first) → Code → Test and analyse. It uses recurring phrases: "Predict, then run", "Can we avoid repeated work?", "Compare all methods on the same tests", "A chart shows in a second what a table hides". It also includes a knapsack lesson (greedy by ratio vs brute force vs recursive yes/no vs DP) that is structurally the same as DonorBridge's greedy vs exact vs ILP. Using these exact step names and phrases as section labels will show evaluators the team learned the course, not just the topic.

### Cited Findings
- Patterns notebook template: "Step 1: Understand" (Input, Output, worked examples) → "Step 2: Decompose" ("(a) take one ID, (b) check whether it appears again, (c) repeat for every ID") → "Step 3: Pseudocode" → "Step 4: Approach — Brute force: compare every pair" → "Step 5: Code" → "Step 6: Test and analyse — Edge cases: empty list, one item, exactly two equal items." — [34 Patterns_1.ipynb](<file:///Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/34 Patterns_1.ipynb>)
- The same notebook continues with "Predict, then run" ("how many comparisons does `dup_brute` make?" → "n(n-1)/2, so the cost is O(n²). If n grows 10 times, the work grows about 100 times."), then "Can we avoid repeated work?" and "Compare all methods on the same tests". — [34 Patterns_1.ipynb](<file:///Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/34 Patterns_1.ipynb>)
- HandlingData: "Let us execute all 3 solutions and measure them on different sizes of input data. Which one grows fastest? How can we showcase or present this data?" … "The brute-force line climbs steeply, and the other two look flat. **A chart shows in a second what a table hides.**" — [36 HandlingData.ipynb](<file:///Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/36 HandlingData.ipynb>)
- Greedy notebook sequence: "Greedy Algorithm with Greedy criteria as Value to Weight ratio" → "Greedy Algorithm with Bruteforce approach" → "Check the time complexity of these 2 algorithms" → "Track how much time each of these algorithms take" → "Greedy Algorithm with Recursive approach: … we make one 'Yes/No' decision per item and let the function call itself to handle the remaining items" (code comments "Include the current item" / "Exclude the current item") → "Knapsack_dynamic programming with Tabulation … (O(n * W))". — [33 Greedy_Algorithm.ipynb](<file:///Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/33 Greedy_Algorithm.ipynb>)
- Patterns_4 adds "Analyse", "What if?" (e.g. "If managers ask 10,000 questions, are we adding the same days again and again?"), "Step 4 again: Avoid repeated work", "Compare brute force and prefix sums", and a "pattern map" whose first row is "Hashing (dict/set) | 'Have I seen this?', counting, matching pairs | Remember items for instant lookup | O(n)". — [38 Patterns_4 (1).ipynb](<file:///Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/38 Patterns_4 (1).ipynb>)
- Algorithm-efficiency notebooks: "Algorithmic Complexity", "Measuring Time", repeated "Check the Complexity of this code / Calculate Order of Operations", and memoisation as "the core idea behind Dynamic Programming: … solve each sub-problem only once". — [20 Algorithm_Efficency_original.ipynb](<file:///Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/20 Algorithm_Efficency_original.ipynb>), [21 Algorithm_Efficency_Examples_original.ipynb](<file:///Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/21 Algorithm_Efficency_Examples_original.ipynb>)
- Repo code already follows these ideas:
  - `exact.py` is "for each ring … either skip it or take it … Try both, keep the better one" (the notebook's include/exclude recursion), plus a bound. — [kidney_swap/exact.py](../../kidney_swap/exact.py)
  - `find_rings` is brute-force nested loops with set lookups `(a, b) in pool.arrows`, and checks "the first arrow before the third loop, so we skip most of the work early". — [kidney_swap/rings.py](../../kidney_swap/rings.py)
  - INSTRUCTIONS says that early check "makes it ~10x faster". — [simple_plan/INSTRUCTIONS.md](../../simple_plan/INSTRUCTIONS.md)
  - `run_sweep` finds rings "once per pool. The rings do not depend on p" and picks the count plan once per pool (avoiding repeated work). — [kidney_swap/sweep.py](../../kidney_swap/sweep.py)
- Measured in this session (one laptop, single runs, seed 1, p = 0.8, so timings are noisy and indicative only):
  - Hand-written ExactSolver: ≈0.0005 s at 14 families (38 rings), 0.0024 s at 16, 0.0088 s at 18, 0.15 s at 20 (89 rings), 0.30 s at 24.
  - GreedySolver stayed ≈0.00002 s throughout.
  - A 100-family pool (seed 0) has 2,725 arrows and 5,349 candidate rings.

  — read-only run of [kidney_swap/exact.py](../../kidney_swap/exact.py) and [kidney_swap/greedy.py](../../kidney_swap/greedy.py)

### Inferences
- Map the talk directly onto the course's routine and say the step names aloud:

  | Course step | DonorBridge evidence | Course phrase to reuse |
  | --- | --- | --- |
  | Step 1 Understand | Input/output/measure; the 6-family example (like the notebook's "Example 1 / Example 2") | "Input… Output…" |
  | Step 2 Decompose | 5 steps → one file per step, one owner per file | "(a)… (b)… (c)…" |
  | Step 3 Pseudocode | INSTRUCTIONS.md blocks for `find_rings`, `best_from`, `run_sweep` | "Pseudocode" |
  | Step 4 Approach | Brute force first: nested loops for rings, take/skip recursion for plans; then greedy and ILP | "Brute force first" |
  | Step 5 Code | `kidney_swap/` (one file per person, under ~100 lines, beginner-readable) | — |
  | Step 6 Test and analyse | Edge cases, predict-then-run, compare all solvers on the same pools, time them, one chart | "Predict, then run", "Compare all methods on the same tests", "A chart shows in a second what a table hides" |

- Present the algorithm slide as "the knapsack lesson, applied". Picking non-overlapping rings is like picking items under a capacity, except the constraint is "no family twice" (set packing).
  - Greedy by value is the notebook's greedy by ratio, and it fails here as it can there (3 vs 5).
  - Exact is the notebook's recursive Yes/No approach.
  - The ILP plays the role DP plays in the notebook: a more powerful method that is checked against the brute-force answer.
- One "Predict, then run" moment that is almost free:
  - Predict: a 3-ring beats a 2-swap on overlapping families only when 3p³ > 2p², that is p > 2/3. So below p ≈ 0.67 a failure-aware planner should almost never pick 3-rings, and the 3-way gain should fall to about zero.
  - Run: the sweep shows exactly 0.0% gain at p = 0.6 and 0.5.

  This is the course's habit (predict, then run) applied to the team's own result. It is also a strong signal of understanding, because the formula is in [docs/original_plan.md](../../docs/original_plan.md).
- "Can we avoid repeated work?" slide or line: three concrete optimisations a beginner can follow.
  1. Check the first arrow before the third loop (~10×).
  2. Use a set for arrows ("Have I seen this?", the hashing pattern).
  3. Find rings once per pool, not once per p.
- A runtime chart (ExactSolver vs pool size, with Greedy and ILP alongside) would literally enact "measure them on different sizes … A chart shows in a second what a table hides". It is cheap to add as a backup slide even if it is not in the main flow. (Runtime charts are being researched in parallel as a backend upgrade.)

### Gaps
- I did not read every course notebook (for example 14 Recursion, 27 Search, 28 Hashing, 30–32 Sorting). There may be more vocabulary, such as "base case" or "Big-O of recursion", worth echoing.
- No course slide states how the instructor weights "own words" against polish. That is inferred from the rubric wording only.

---

## 3. Decomposition evidence: was the plan committed before the code, and how to show it credibly?

### Takeaway
Yes. In the V2 repo the plan (SimplePlan.md), the per-file pseudocode and worked example (INSTRUCTIONS.md) and all check scripts were committed and merged at 21:10 on 22 Nov 2026. The first solver code arrived 51 minutes later (22:01, PR #1). Teammates' files arrived through PRs on 25–27 Nov. The original plan, dated 21 Oct, set a "Design before code" gate for 2 Nov.

Two honest caveats to be ready for:
1. The four setup commits are 10 seconds apart, so they look like an import into a fresh repo rather than organic drafting.
2. A feasibility prototype ran on 21 Oct, before the V2 design.

Present this as a planned "spike, then design, then build" sequence, not as a pristine timeline.

### Cited Findings
- `git log --date=iso --reverse` (all branches), condensed:

  | Commit | Time | What |
  | --- | --- | --- |
  | 4d21b06 | 2026-11-22 21:10:10 | README |
  | 5fe2554 | 21:10:16 | uv project, CLAUDE.md, empty kidney_swap/ |
  | 8122441 | 21:10:17 | "Add the simplified plan and keep the original plan for reference" (SimplePlan.md + docs/original_plan.md) |
  | 4c9ad46 | 21:10:18 | "Add per-file coding instructions and order of work" (INSTRUCTIONS.md, 362 lines) |
  | 71ae129 | 21:10:19 | "Add check scripts: one per file, with plain-English failure messages" (10 files, 1,123 lines) |
  | 1d492c1 | 21:10:20 | merge 'setup' |
  | 08ff760 | 22:01:47 | "Lead: add ilp.py, compare_solvers.py and main.py" (first code) |
  | ac3d198 to 32021c3 | 25–27 Nov | greedy.py/exact.py (and branch-and-bound iterations), rings.py, CI, sweep.py, pool.py, demo.py |
  | 68b712d | 2 Dec | charts.py (PR #9, still open) |
  | 777bab2 onwards | 2 Dec | web app; GitHub Pages deploy |

  — `git log` on the repo (read-only)
- PR history (`gh pr list --state all`):
  - #1 Lead (merged 22 Nov).
  - #2 Matching rings.py, #3 Heuristics, #4 CI checks, #5 Generator pool.py, #6 Matching demo.py (all merged 25 Nov).
  - #7 Simulation sweep.py (merged 27 Nov).
  - #9 Heuristics charts.py (open, 1 Dec).
  - #10 UI web app (merged 2 Dec).

  — `gh pr list` (read-only)
- Planned process: "Code starts only after the design gate on 2 Nov". Week 2 done-when: "Flowchart and pseudocode for every module committed with dates". Week 1: "the 8-family pool solved by hand on paper". — [docs/original_plan.md](../../docs/original_plan.md)
- The original plan documents a prototype that ran before the design: "Prototype run, 21 Oct 2026. 20 India-calibrated pools of 100 families, each solved exactly…" (with a 21.2% gain at p = 1.0). — [docs/original_plan.md](../../docs/original_plan.md)
- CI runs each person's check script on their PR (introduced in PR #4, 25 Nov). PRs #2 and #3 merged before or around then. — [.github/workflows/checks.yml](../../.github/workflows/checks.yml), `gh pr list`
- The check scripts encode the worked example's expected answers ("used by every check"). So the tests existed before the code they test. — [simple_plan/INSTRUCTIONS.md](../../simple_plan/INSTRUCTIONS.md), commit 71ae129

### Inferences
- Make a "receipts" slide, half flowchart and half evidence:
  - Left: the 5-step flowchart, plus a pseudocode snippet such as `best_from` (skip / take / keep the better).
  - Right: a cropped GitHub screenshot of the commit list with dates highlighted: plan + pseudocode + checks on 22 Nov 21:10 → first code 22:01 → each teammate's PR 25–27 Nov.
  - Caption: "We wrote the answers before we wrote the code: every check script contains the hand-solved 6-family example."

  "Test-first" is a stronger and more memorable claim than "plan-first", and the repo supports it.
- Show the hand-solved worked example. If the paper or whiteboard photo from week 1 exists, a photo is the most credible "before coding" artefact; evaluators trust handwriting more than timestamps. Overlay the INSTRUCTIONS.md table (arrows, rings, p = 1.0 and p = 0.6 answers) next to it.
- Pre-empt the 10-second cluster rather than hope nobody notices. One line in the docs, not on stage unless asked: "The V2 repository was created on 22 Nov from design documents we drafted from 21 Oct (docs/original_plan.md). The plan, pseudocode and checks were committed together before any V2 code. The October prototype was a feasibility spike that we did not reuse."
- Show PR history as the decomposition paying off: five owners, one file each, independent checks, so nobody waited. One screenshot of the merged PR list with role-prefixed titles ("Matching:", "Heuristics:", "Simulation:") is enough.
- Do not show `CLAUDE.md` or check-script internals on stage. They invite "who wrote the checks?" questions better handled in the AI section (Section 6).

### Gaps
- I could not see V1 or the earlier history (pre-22 Nov drafts, Notion or Docs versions of the plan, paper sketches). If they exist with dates (a Google Doc revision history, for example), they would be stronger proof of design before code than the V2 import commits.
- Whether the instructor will inspect git history at all is unknown.

---

## 4. Best practice for a 10-minute technical talk with live demo and five presenters

### Takeaway
Credible guidance converges on a few rules:
- Promise the audience something at the start and show you delivered it at the end.
- Give one intuitive main idea, not every detail.
- Keep the demo to the working core, with a recorded backup and a pre-decided bail-out rule.
- Script and rehearse hand-offs between speakers as a group, with no dead air.

For DonorBridge, the one big idea is: "Plan for failure. Score each ring by expected transplants (k·pᵏ), not by size."

### Cited Findings
- Winston (MIT "How to Speak"): open with an "empowerment promise", meaning what the audience will be able to do or know by the end, and "Finish with a reminder that you have delivered on your promise." — [MIT Alumni Association piece on Winston](https://alum.mit.edu/node/2231); course page [MIT OCW RES.TLL-005 How to Speak](https://ocw.mit.edu/courses/res-tll-005-how-to-speak-january-iap-2018/pages/related-resources/); transcript excerpt [MIT OCW transcript](https://www.ocw.mit.edu/courses/15-371-innovation-teams-fall-2024/Unzc731iCUY_transcript.pdf)
- Peyton Jones, Hughes and Launchbury ("How to give a good research talk", SIGPLAN Notices 1993; Microsoft Research talk): the goal is to give the audience "an intuitive feel for the main idea". Common mistakes include trying to impress with brainpower and presenting all the technical details. Do a trial run with a friendly audience. (From search summaries of the talk and handouts; full text not fetched.) — [Microsoft Research: How to give a great research talk](https://www.microsoft.com/en-us/research/academic-program/give-great-research-talk/), [handout PDF](https://john.cs.olemiss.edu/~hcc/researchMethods/notes/PeytonJones/Giving_talk_handout.pdf)
- Group hand-offs:
  - Monash: "Each presenter should play an equal part in the presentation. Script and practise the handovers between presenters." — [Monash: long and group presentations](https://www.monash.edu/student-academic-success/present-confidently/develop-an-oral-presentation/long-presentations-and-group-presentations)
  - Hamilton College: "Make sure transitions between speakers is smooth — don't leave gaps where no one is speaking, or speak over one another. These transitions should be well-rehearsed." — [Hamilton College: Presenting in a group](https://hamilton.edu/academics/centers/oralcommunication/guides/presenting-in-a-group)
  - UT Arlington names hosted, un-hosted, "overhand" (the outgoing speaker introduces the next) and topical transitions. — [UTA: Team presentation five formats](https://www.uta.edu/academics/schools-colleges/business/news-and-events/releases/2024/08/21/five-formats)
  - USC: the most critical thing is to "practice as a group". — [USC group presentation guide](https://libguides.usc.edu/writingguide/assignments/grouppresentation)
  - Portsmouth: agree hand-overs in advance; non-speakers should face the speaker and stay engaged. — [Portsmouth library: speaking skills](https://library.port.ac.uk/academic-support/presentations-and-group-work/speaking-skills-and-presentations)
- Live-demo risk (practitioner advice, not research):
  - Keep "a screencapture of it on video, on your laptop", stored "on device, on USB, and in the cloud". A backup machine does not protect against Wi-Fi or power failures. — [Redgate Simple Talk: avoid demo fails](https://www.red-gate.com/simple-talk/career/how-to-avoid-demo-fails-when-presenting-at-tech-conferences/)
  - "For every demo you give, think about how it could go wrong and what your backup plan will be." — [Lorna Jane: Live demo risks and rewards](https://lornajane.net/posts/2017/live-demo-risks-and-rewards)
  - Do not update your machine right before the talk. If a fix is not quick, drop it and fall back to the video. — [Sessionize playbook: technical issues](https://sessionize.com/playbook/technical-issues-during-sessions)
  - "Don't spend time making apologies or fiddling with the equipment." — [Toastmasters: prepare your technology](https://toastmasters.org/magazine/magazine-issues/2020/dec/prepare-your-technology-like-a-pro)
  - Conference Wi-Fi rarely works, so presentations should work offline. — [WeAreDevelopers: presentations should work offline](https://www.wearedevelopers.com/magazine/602-why-presentations-should-always-work-offline-even-at-online-conferences)
- Hackathon demo advice (community sources): open with purpose ("What drove you to build what you built?") and show the working core. A strong project with a confusing demo loses to a simpler one the judges understand (JetBrains judging notes, June 2026; 403 on fetch, so this is from the search summary). — [Hackathon demo guide (Google Doc export)](https://docs.google.com/document/d/1kob1aZ6VLQ0li-66onzF09WxdI9sjHPI-zHznm353tk/export?format=pdf), [JetBrains: How to win a hackathon, notes from the judging table](https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/)
- Project-specific risks found in the repo:
  - The web app "needs internet for three.js and the fallback font", and the 3D model "can't load from a double-clicked file" (it needs a local server). — [web/README.md](../../web/README.md)
  - `models/kidney-shell.glb` is ~8 MB and `kidney-right.glb` ~1.5 MB. — `git log --stat`
  - The full sweep took 140 s in the saved export, against the "about a minute" comment in `main.py`. Do not run it live. — [web/data/results.js](../../web/data/results.js), [kidney_swap/main.py](../../kidney_swap/main.py)
- The team's own plan: "Three timed rehearsals under 10 minutes; clinical Q&A drill". Risk "Talk runs long → First dry run over 11 minutes → One ring picture, one crossover chart, and the maths kept to the three formulas". — [docs/original_plan.md](../../docs/original_plan.md)

### Inferences
- Empowerment promise for DonorBridge: "In ten minutes you'll be able to say, for any hospital, whether 3-way kidney swaps are worth allowing, from one number: how often their final tests pass." Close by keeping it: "So: if more than about 82% of final crossmatches pass, allow 3-way rings, and pick them by expected transplants, never by count."
- Hook (under 30 s): a two-family swap picture, then a third family that only a ring can help. Then the timeline: Supreme Court asked NOTTO for national swap guidelines (19 Nov 2025) → Delhi High Court said the law does not bar swaps among more than two pairs (26 May 2026) → NOTTO's national swap portal (Aug 2026). So the question "should India use 3-way rings?" is live now. Sources are the URLs in [docs/original_plan.md](../../docs/original_plan.md); I did not re-verify them this session.
- Give the 3D kidney 10 seconds at most as a title backdrop. It is polish, not evidence, and the rubric awards no marks for it. Spending demo time on it risks the JetBrains "confusing demo" failure mode.
- Demo risk mitigation for this project:
  1. Run the site from `uv run python -m http.server 8000 --directory web`, and keep the GitHub Pages site open in a second tab as fallback. Preload both before the slot.
  2. Vendor three.js and the font locally, or confirm the room's Wi-Fi beforehand. If Wi-Fi fails, the CLI demo (`uv run python kidney_swap/demo.py`) needs no internet and is the fallback for Normal case 1.
  3. Record a 2-minute screen video of the exact demo path, on laptop, USB and cloud.
  4. Bail-out rule: if anything takes more than 10 s, the driver says "here's the recording" and continues.
  5. Freeze dependencies (no `uv sync` or OS update on the day).
  6. Use precomputed sweep results (Sweep view). Never run `main.py` live.
- Five presenters in 10 minutes means about 2 minutes each, so each hand-off must be one sentence. Use overhand transitions that also signpost the rubric ("…which is why we had to choose an algorithm. Criterion 4: over to our Heuristics owner, who wrote the exact solver."). Each person presents the criterion that matches the file they wrote. This also answers "everyone can explain their own file" ([SimplePlan.md](../../SimplePlan.md)).
- Rehearsal protocol:
  1. A full run with a stopwatch, target 9:00–9:15 (leaving ~45 s buffer for hand-offs and demo lag).
  2. A second run with a deliberate failure: kill Wi-Fi mid-demo and practise the fallback.
  3. A third run in front of a friendly non-team audience, then a 15-minute Q&A drill using Section 8.

  Record every run on a phone and cut anything that ran over.
- Rough script length: about 1,100–1,300 spoken words for 9 minutes at a conversational pace, excluding the demo. This is a rule-of-thumb estimate, not sourced; calibrate by timing the rehearsals.

### Gaps
- No credible source found for an exact words-per-minute figure or for the ideal number of slides for 10 minutes. These are left as rehearsal-calibrated rules of thumb.
- I could not fetch the full Peyton Jones paper text or the JetBrains article (403). Their points are from search summaries.

---

## 5. What makes evaluators say "wow": judging criteria for student projects

### Takeaway
Across ACM's Student Research Competition, hackathon rubrics and judges' notes, top projects share five things: a clear problem and motivation, a distinctive approach, rigorous methods with evidence, a significant or surprising result, and a clear presentation. Code quality alone is rarely scored. DonorBridge's "wow" assets are:
- A counterintuitive finding: maximising the number of planned transplants backfires below p ≈ 0.84.
- Two independent solvers that agree on 100/100 pools.
- A live lab the audience can steer.
- Candour about its limits.

### Cited Findings
- ACM SRC general judging criteria (from search summary of the official page):
  - Abstracts: problem and motivation (5), background and related work (5), approach and uniqueness (10), results and contribution (10).
  - Visual and oral rounds: oral presentation (10), visual presentation (10), research methods (15), significance of contribution (10).
  - Semi-finals: knowledge of the research area (15), contribution (10), presentation (10).
  - Grand Finals follow "problem & motivation, background & related work, uniqueness of the approach, and their results & contributions".

  — [ACM SRC General Judging Criteria](https://src.acm.org/judging), [ACM SRC for students](https://src.acm.org/about/for-students)
- MLH-style hackathon judging (from an MLH-derived rules document): four criteria weighed equally, and "The judging criteria do not include how good the code is". One commonly cited dimension is learning (did the team try something new). MLH rules: "if you do not credit your AI usage, you will be disqualified". These are search summaries; organisers can change rubrics. — [MLH judging plan](https://guide.mlh.io/general-information/judging-and-submissions/judging-plan), [MLH rules for your hackathon](https://guide.mlh.io/general-information/judging-and-submissions/rules-for-your-hackathon), [DiamondHacks judging criteria (MLH-derived)](https://github.com/annaowens/DiamondHacks21/blob/master/Judging%20Criteria.md)
- Judges' notes: clarity beats complexity, so a strong project with a confusing demo loses to a simpler one judges understand. — [JetBrains: notes from the judging table (2026)](https://blog.jetbrains.com/ai/2026/06/how-to-win-a-hackathon-notes-from-the-judging-table/)
- Contrasting advice: one Salesforce developer post advises against spending pitch time on challenges, because it draws attention to weak points. — [Salesforce: deliver a winning pitch](https://developer.salesforce.com/blogs/2014/07/deliver-winning-pitch-hackathons). This conflicts with the course rubric, which explicitly asks for assumptions and simplifications, and with ACM SRC's weighting of research methods. For this course, honesty about limits is graded.
- DonorBridge's surprising result: picking 3-way plans by raw count gives −2.5% at p = 0.8 and −15.7% at p = 0.6 against 2-way only. Picking by expected value never falls below 2-way (0.0% at p ≤ 0.6). — [web/data/results.js](../../web/data/results.js)
- Rigour assets:
  - 100/100 Exact = ILP. — [web/data/results.js](../../web/data/results.js)
  - A browser "Re-check in browser" button that re-runs the comparison with a JavaScript copy of the Python code ("including Python's random number generator, so seeds match"). — [web/README.md](../../web/README.md)
  - Per-file checks in CI. — [.github/workflows/checks.yml](../../.github/workflows/checks.yml)
- Greedy really does lose. In this session's read-only run, greedy found fewer transplants than exact at p = 1.0 in 15 of 41 random 14-family pools (seeds 0–40). Seed 5: greedy picks one ring (1, 3, 9) = 3 transplants; exact picks (1, 12, 3) + (8, 14, 9) = 6. — read-only run of [kidney_swap/greedy.py](../../kidney_swap/greedy.py) and [kidney_swap/exact.py](../../kidney_swap/exact.py)

### Inferences
- The ACM SRC structure maps neatly onto the course rubric: problem and motivation = criterion 1; approach and uniqueness = 3 and 4; methods = 4 and the correctness evidence; results and significance = the sweep; presentation = everything. Borrow its "results and contribution" emphasis: state the answer (p* ≈ 0.82) and the contribution (the count-vs-expected trap) in one sentence each.
- "Wow" ranking for this audience:
  1. The surprise: "more planned transplants, fewer real ones".
  2. Interactivity: an evaluator calls out a seed or a p, and the Lab updates live.
  3. Proof: the Exact = ILP 100/100 slide and the in-browser re-check.
  4. Candour: a limits slide that says what would change the answer.
  5. Polish: the glass kidney.

  Spend time in that order.
- Avoid the "you just called a solver" trap the original plan itself flagged ([docs/original_plan.md](../../docs/original_plan.md)). Make the hand-written exact solver and greedy visible, and position the ILP as the fast tool that "we refuse to trust until our own brute-force agrees".
- Show "not cherry-picked": after the 6-family example (greedy 3 vs exact 5), say "this isn't a cherry-picked toy. In 15 of 41 random 14-family pools greedy left transplants on the table." Seed 5 in the Lab (14 families) shows 3 vs 6 live, provided the JS Lab matches Python as the README claims. Verify in rehearsal.

### Gaps
- The ACM SRC official page could not be fetched directly. Point values come from the search summary of src.acm.org/judging.
- No academic study found that quantifies what makes evaluators say "wow". The ranking above is a synthesis of rubrics and practitioner advice.

---

## 6. AI-usage disclosure: current guidance and an exemplary section (draft)

### Takeaway
2024–2026 university guidance converges on a few required elements:
- Name the tool.
- Say where and how it was used.
- Describe prompts or interactions.
- Explain how outputs were verified.
- Say what was changed or done independently.
- Keep drafts and outputs as evidence.

An exemplary section adds one concrete, true story where the AI was wrong and the team's own checks caught it. DonorBridge's commit messages carry no AI attribution by team rule, so the talk and docs are the only place evaluators learn about AI use. Be specific and generous.

### Cited Findings
- Loughborough: students must acknowledge and describe use. AI outputs are referenced like personal communication (Cite Them Right Harvard example "OpenAI (2025) ChatGPT response to …"). "Remember to save AI outputs and drafts of your work to show the development of your own ideas." — [Loughborough: acknowledge, describe and reference GenAI](https://www.lboro.ac.uk/students/handbook/assessments/assessment-information/generative-ai/)
- Salford: example declarations name the tool (e.g. Microsoft Copilot) and ask "How you verified it: Show how you checked the information before using it". From the search summary; the page returned 403. — [Salford: Acknowledging Gen AI use](https://www.salford.ac.uk/node/85611/)
- Birmingham: describe "how the information or material was generated (including the prompts you used with the generative AI tool)". — [Birmingham: acknowledging and citing GAI](https://www.birmingham.ac.uk/libraries/education-excellence/gai/acknowledging-gai-by-students)
- Hong Kong Baptist University (2025): declare the tools used, how and why they were used, and what was learned. — [HKBU GenAI Advisory Guidelines for students 2025](https://ar.hkbu.edu.hk/f/upload/6036/GenAI_Advisory_Guidelines__Summarised_version_for_students__2025.pdf)
- Cambridge provides a template declaration of permitted AI use; department-specific guidance takes precedence. — [Cambridge CSHSS template declaration](https://www.cshss.cam.ac.uk/education/generative-artificial-intelligence-ai-and-scholarship/template-declaration-use-generative)
- Melbourne provides templates, including a declaration for work that used no AI. — [Melbourne: guidelines for student GenAI use](https://www.unimelb.edu.au/tli/lda/genai-hub/resources-links/guidelines-for-allowing-student-genai-use-in-assessment)
- University of Canterbury sample: "The output from the generative artificial intelligence was adapted and modified for the final response." — [Canterbury: citing generative AI](https://www.canterbury.ac.nz/study/study-support-info/citations-and-referencing/generative-ai)
- MLH hackathons disqualify uncredited AI use (from search summary). — [MLH rules for your hackathon](https://guide.mlh.io/general-information/judging-and-submissions/rules-for-your-hackathon)
- Repo facts relevant to disclosure:
  - Project rules forbid "co-author: claude" and "generated with claude code" lines in commits and PRs. — [CLAUDE.md](../../CLAUDE.md)
  - The code style is written so "a beginner who has done Python up to OOP must be able to read every file", and "When helping a teammate, explain and give hints rather than writing their whole file". — [CLAUDE.md](../../CLAUDE.md), [SimplePlan.md](../../SimplePlan.md)
  - Teammates' files were committed by their own accounts through role-named PRs (#2, #3, #5, #6, #7, #9). — `git log`, `gh pr list`
  - The original plan promised `AI_LOG.md` with "each prompt, what we kept, what we corrected"; it does not exist yet. — [docs/original_plan.md](../../docs/original_plan.md)
- The verification machinery already exists:
  - One check script per file, with plain-English failures. — [simple_plan/checks/](../../simple_plan/checks/)
  - Exact vs ILP on 100 pools. — [kidney_swap/compare_solvers.py](../../kidney_swap/compare_solvers.py)
  - The JS-vs-Python re-check. — [web/README.md](../../web/README.md)
  - The hand-solved 6-family example used by every check. — [simple_plan/INSTRUCTIONS.md](../../simple_plan/INSTRUCTIONS.md)
- Known tool pitfalls recorded in the docs: pulp's default CBC "doesn't run on Apple-silicon Macs" (so HiGHS is used), and "kep_solver fails with PuLP 4.x". — [SimplePlan.md](../../SimplePlan.md), [kidney_swap/ilp.py](../../kidney_swap/ilp.py), [docs/original_plan.md](../../docs/original_plan.md)

### Inferences
- Draft AI-usage slide (about 45 seconds, one slide, three columns). Title: "Criterion 6: How we used AI (Claude), and how we kept it honest".

  | AI helped with | We did ourselves | How we checked AI's work |
  | --- | --- | --- |
  | Turning our October plan into a one-page SimplePlan, per-file pseudocode and the check scripts | Chose the question, the 5% threshold, and every assumption; solved the 6-family example by hand | Every check encodes the hand-solved answers, so any AI suggestion had to reproduce numbers we worked out on paper |
  | Explaining concepts and hints while each of us wrote our own file (recursion, branch and bound, ILP basics) | Each file written and committed by its owner through their own PR; each owner can explain it line by line | CI runs each owner's check on their PR |
  | Scaffolding the Lead's ILP and the web UI (3D landing, Lab, Proof view) | Decided what the UI must show; reviewed the numbers against Python | Exact = ILP on 100/100 pools; the "Re-check in browser" button compares the JS copy against Python results |

  Bottom line on the slide: "Where AI was wrong: <one true example>. What we learned: AI is fast at code and confident when wrong; our hand-solved example was the referee."
- The "AI was wrong" story must be true. Candidates to check with the team (do not use unless confirmed):
  - Did an AI suggestion use pulp's default CBC solver, which failed on Apple-silicon Macs and led to the HiGHS switch?
  - Did AI-written ring-finding code use `a < b < c` and lose rings like (2,5,3)? INSTRUCTIONS lists this as a "common mistake".
  - Did the JS copy disagree with Python before the re-check button was added?
  - Did AI claim a number (for example "about a minute" or 0.25 s per solve) that measurement contradicted? The saved sweep took 140 s.
  - Did the exact.py branch-and-bound go through the iterations visible in commits 6d41714 and 891dd67 because a first bound was wrong?
- Draft written AI statement for the documentation, adapted from the Loughborough, Salford and Birmingham elements:

  > **AI usage statement.** We used Anthropic's Claude (via Claude Code) during November–December 2026 for:
  > (a) condensing our original project plan into SimplePlan.md and per-file instructions with pseudocode;
  > (b) drafting the check scripts and the CI workflow;
  > (c) explanations and hints while each teammate wrote their own file in `kidney_swap/` (pool.py, rings.py/demo.py, greedy.py/exact.py, sweep.py);
  > (d) scaffolding the Lead's ilp.py/compare_solvers.py/main.py and the web interface in `web/`.
  >
  > We did not use AI to choose the research question, the 5% threshold, the assumptions, or the interpretation of results. We solved the 6-family example by hand before coding, and every check script tests code against those hand-worked answers.
  >
  > We verified AI-assisted code in four ways: (1) per-file checks run in CI on every pull request; (2) our hand-written exact solver and the ILP agree on all 100 random pools; (3) the web app's JavaScript copy is re-checked against the Python results; (4) each owner explained their file to the team.
  >
  > One case where AI was wrong: <true example, what the check showed, what we changed>.
  >
  > Prompts and key outputs are kept in AI_LOG.md. [If not kept: "We did not keep a full prompt log; AI_LOG.md summarises the main interactions from memory and commit history."]
- On stage, the AI section should come from a teammate who did not do the AI-heavy work, for example a teammate who wrote their own file with hints. That speaker can credibly say "I wrote pool.py myself; Claude explained `random.Random(seed)` when I was stuck". It turns AI disclosure into evidence of learning.
- Do not over-claim independence for the UI or the Lead's files, which were AI-scaffolded according to the brief. Under-disclosure is the only way this section can lose marks.

### Gaps
- I do not know the team's actual prompts, which AI suggestions were rejected, or a confirmed "AI was wrong" incident. The team must supply these.
- IIM Bangalore's own GenAI policy for coursework was not searched (to avoid institution-specific personal searches). The team should check the course outline or LMS for any required declaration format. Local rules take precedence over the UK and Australian examples above.

---

## 7. Responsible framing for a medical topic

### Takeaway
Stay inside the team's competence:
- This is a decision-support simulation on simulated patients, using published blood-group statistics.
- Clinicians and transplant committees decide.
- "Unmatched" means "waits for the next matching round", not "denied".

Present limitations as the reason the answer is trustworthy ("here is exactly what would move p*"), and give clinical questions a polite hand-off line.

### Cited Findings
- Team framing, already written: "every family already has a willing donor, and better matching only lets more of them go ahead. Clinicians and committees decide, not software. 'Unmatched' means waiting for the next round. All patients are simulated." Risk register: "Medical rabbit hole … questions go into a 'limitations' list." "Say so on the first results slide: real statistics, simulated patients." — [docs/original_plan.md](../../docs/original_plan.md)
- Model inputs and their sources:
  - Blood mix from Agrawal et al. 2014 (10,000 Indian donors: O 37.12%, A 22.88%, B 32.26%, AB 7.74%).
  - A fixed 0.89 tissue-pass chance ("unrelated-pair crossmatch is positive about 11% of the time").

  — [kidney_swap/pool.py](../../kidney_swap/pool.py); source paper [Agrawal et al. 2014](https://doi.org/10.4103/0973-6247.137452)
- Real schemes match in periodic rounds. The UK Living Kidney Sharing Scheme runs matching "normally … quarterly, in January, April, July and October, to identify two-way and three-way paired exchanges, and altruistic donor chains". — [NHS ODT: UK Living Kidney Sharing Scheme](https://www.odt.nhs.uk/living-donation/uk-living-kidney-sharing-scheme)
- The UK's Glasgow-developed algorithm has included three-way exchanges since July 2008, short chains since January 2012, and long chains since April 2015. — [University of Glasgow: living kidney transplantation impact](https://www.gla.ac.uk/schools/computing/research/researchimpact/livingkidneytransplantation)
- An undated Sunday Post article reports a maximum of three pairs per exchange in the UK scheme (may be outdated). — [Sunday Post: altruistic donors](https://sundaypost.com/fp/altruistic-donors)
- Failure-aware matching is an established research line. Dickerson, Procaccia and Sandholm (Management Science 65(4), 2019) address "cycles and chains in proposed matches failing after the matching algorithm has committed to them". They show failure-aware matching "can significantly increase the expected number of lives saved", robust to uncertainty about the true failure rate. — [Failure-Aware Kidney Exchange (NSF PAR copy)](https://par.nsf.gov//servlets/purl/10120603), [INFORMS DOI](https://pubsonline.informs.org/doi/pdf/10.1287/mnsc.2018.3026)
- An INFORMS press release (via search summary; 403 on fetch) attributes to UNOS that "about 90 percent of planned matches do not occur due to last-minute failures". Causes include positive crossmatches, illness and donors withdrawing. This is a press-release-level claim. — [INFORMS news release](https://www.informs.org/News-Room/INFORMS-Releases/News-Releases/Even-with-the-latest-innovations-in-kidney-exchange-most-planned-transplants-cannot-actually-be-carried-out-A-new-study-introduces-an-approach-that-can-roughly-double-success-rates)
- Indian context cited in the plan (not re-verified this session):
  - Kute et al. 2025: 1,839 exchanges at 65 centres. — [Kute et al., Lancet Regional Health SE Asia (2025)](https://doaj.org/article/14696faa1aba41eebc41609311d7cf00)
  - Women were 70.7% of living donors but 22.7% of recipients in 2025. — [The South First on NOTTO gender data](https://thesouthfirst.com/health/keralam-and-delhi-different-states-same-story-women-donate-more-kidneys-but-receive-fewer/)
  - Legal hooks. — [Supreme Court, 19 Nov 2025](https://www.supremecourtcases.com/indian-society-of-organ-transplantation-v-union-of-india-and-others/), [Delhi High Court W.P.(C) 7473/2026, 26 May 2026](https://delhihighcourt.nic.in/app/showFileJudgment/59626052026CW74732026_123111.pdf), [ThePrint on NOTTO portal, 13 Aug 2026](https://theprint.in/health/800-medical-colleges-capable-of-retrieving-organs-but-just-200-do-how-notto-aims-to-revamp-transplants/3013925/)

### Inferences
- Put a one-line disclaimer on the first results slide and say it once: "Real blood-group statistics, simulated families. A planning aid for policy-makers; clinicians and committees decide every transplant."
- Hand-off lines for clinical questions (rehearse them):
  - On medical details (HLA, sensitisation): "That's a clinical judgement outside our competence. What our model can say is how the answer moves if that factor lowers p for some families: …"
  - On ethics: "Our objective counts every patient equally; a fairness rule would change which rings are picked. We list it as the first extension rather than guess at the right weights."
  - On "who is left out": "Unmatched families aren't refused. They wait for the next round, like the UK's quarterly runs."
- Limitations as strength. Turn the limits slide into a "What would move p*?" table with direction arrows:
  - Lower p for highly sensitised patients: p* likely ↑, because 3-rings get riskier.
  - Altruistic chains: 3-way value likely ↑ (chains are not all-or-nothing in many designs).
  - Back-arcs and fallbacks inside 3-rings: the 3-way value ↑.
  - Bigger national pools: more 2-way options, so the effect on the 3-way gain is uncertain.

  Saying the direction (even with a "likely") shows understanding. Saying the magnitude needs experiments. Several of these (recourse/back-arcs, sensitisation generator, pool size, who is left out) are being researched in parallel as backend upgrades.
- Be careful with the 90% UNOS figure. It covers all reasons a planned match fails, from a press release about US data. It is not a final-crossmatch rate for Indian centres. Use it only to say "failure after planning is real and large", not to set p.
- The 3D kidney models carry licences (CC BY-NC 4.0 and CC BY 4.0) and are credited on the page ([web/README.md](../../web/README.md)). Keep the credits visible. Non-commercial coursework use fits CC BY-NC.

### Gaps
- No Indian data found for final-crossmatch or last-minute failure rates in paired exchange. This is the most important missing number for real-world p and a strong "future work: NOTTO portal data" line.
- The current UK maximum cycle size was not confirmed from NHSBT itself (the page text was cut off).

---

## 8. Likely Q&A: top 15 questions with crisp, honest answers

### Takeaway
Most hard questions fall into five families: solver choice and correctness, model assumptions (p uniform, 5%, 0.89), confidence in p*, scope (chains, longer rings, fairness, real data), and AI. Each has a short honest answer grounded in the repo. Rehearse them as a drill, with the file owner answering questions about their file.

### Cited Findings
- Facts the answers rely on:
  - The ILP is used for 100-family runs; ExactSolver is "only for small pools … Its main job is to prove the ILP is right". — [kidney_swap/exact.py](../../kidney_swap/exact.py), [kidney_swap/ilp.py](../../kidney_swap/ilp.py)
  - Exact = ILP on 100/100 random 10-family pools at p = 1.0 and 0.7, with values compared using a 1e-9 tolerance. — [kidney_swap/compare_solvers.py](../../kidney_swap/compare_solvers.py), [web/data/results.js](../../web/data/results.js)
  - With rings capped at 2 the problem is a matching (polynomial time). Allowing 3-family rings makes it NP-hard (Abraham, Blum and Sandholm 2007). — [docs/original_plan.md](../../docs/original_plan.md), paper [Abraham, Blum, Sandholm 2007](https://home.ttic.edu/~avrim/Papers/ec150abraham.pdf)
  - Ring value is k·pᵏ, so a 3-ring beats a 2-swap only when p > 2/3. — [docs/original_plan.md](../../docs/original_plan.md), [kidney_swap/rings.py](../../kidney_swap/rings.py)
  - At exactly p = 2/3 the two values tie mathematically (8/9). In floating point, Python gives 3p³ = 0.8888888888888886 < 2p² = 0.8888888888888888, so the 2-swap wins the tie by rounding. — read-only Python run this session
  - Sweep table and p* = 0.82; count-picked plan below 2-way for p < ~0.84. — [web/data/results.js](../../web/data/results.js)
  - The prototype (sensitisation-calibrated, 21 Oct) showed a +21.2% gain at p = 1.0, +9.3% at 0.8 and +3.5% at 0.7 (implying p* ≈ 0.73). Its count-picked gain was +3.2% at 0.8 and −5.8% at 0.7 (zero crossing ≈ 0.76). — [docs/original_plan.md](../../docs/original_plan.md); the 0.726 interpolation also appears in [simple_plan/INSTRUCTIONS.md](../../simple_plan/INSTRUCTIONS.md)
  - Deferred items: altruist chains, 4-rings, fairness and gender, regional pools, night-before re-solve, runtime charts. — [SimplePlan.md](../../SimplePlan.md)
  - "India has done up to 10" in longer exchanges, per the original plan's decision table. — [docs/original_plan.md](../../docs/original_plan.md)
  - The UK includes three-way exchanges (since 2008) and chains (since 2012/2015). — [University of Glasgow impact page](https://www.gla.ac.uk/schools/computing/research/researchimpact/livingkidneytransplantation)
  - Failure-aware matching increases expected transplants on real US match-run data. — [Dickerson et al. (NSF PAR copy)](https://par.nsf.gov//servlets/purl/10120603)

### Inferences
Draft answers (about 20–30 seconds each; the owner named in brackets answers).

1. **"Why not just use the ILP?"** (Lead)
   "We do, for the 100-family runs. It is the only one fast enough. But a solver library is a black box, so we didn't trust it until our own hand-written exact solver, which tries every take-or-skip combination, agreed with it on 100 out of 100 random pools. Greedy is there to show why a quick rule isn't enough: on our example it finds 3 transplants where 5 are possible."

2. **"How do you know your solver is correct?"** (Heuristics / Lead)
   "Three layers:
   - Every file has a check script built on a 6-family example we solved by hand before coding, and it runs on every pull request.
   - Two completely different methods, our recursive exact solver and the ILP, agree on all 100 random pools at two values of p.
   - The web app re-runs that comparison in the browser, from a JavaScript copy of the code, at the click of a button."

3. **"Is this NP-hard, and why does it matter if 100 families solve in a second?"** (Heuristics)
   "Yes. With only 2-way swaps it's a matching problem, solvable efficiently. Allowing 3-way rings makes it NP-hard (Abraham, Blum and Sandholm, 2007). NP-hard is about the worst case as pools grow. Our own exact solver shows the blow-up: under a millisecond at 14 families, about 0.3 s at 24. A national pool from NOTTO's portal could have hundreds or thousands of pairs, and longer rings or chains make it worse. That's why the real runs use an ILP, a method built for such problems, and why we check it rather than assume it."

4. **"Why is p the same for every arc?"** (Generator / Simulation)
   "It's our biggest simplification, chosen so one number answers the policy question. In reality highly sensitised patients fail final tests more often. If their p is lower, rings containing them get riskier, so we'd expect 3-way rings to be worth even less, pushing p* up. Read our 0.82 as 'the average pass rate a programme needs'. A per-patient p is our first extension, and the same expected-value scoring handles it: multiply each arrow's own p."

5. **"Is 5% a meaningful threshold?"** (Simulation)
   "It's a policy choice, not a clinical fact. We picked it as 'big enough to justify the extra logistics of 3-way surgeries'. That's why we show the whole curve: at 10% the cut-off would be about p = 0.98, at 2% about p = 0.73 (read off our sweep). Anyone can pick their own threshold from the chart. What doesn't depend on the threshold is the second finding: picking rings by count is worse than 2-way only below about 0.84."
   (Interpolated from the table: 2% falls between 0.8 at 4.28% and 0.7 at 1.07%, about 0.73; 10% falls between 1.0 at 10.69% and 0.9 at 7.48%, about 0.98. Verify before saying it.)

6. **"What about altruistic chains?"** (Lead / Matching)
   "We left them out deliberately; it's on our assumptions slide. Chains started by an altruistic donor don't need to close a loop, and in many designs a chain that breaks still delivers the transplants before the break. So chains would likely make longer exchanges more valuable, and our answer is conservative on that front. The UK has used chains since 2012. Adding them means one more kind of 'ring' in the same ILP."

7. **"What would change with real data?"** (Generator)
   "Four things:
   - The pool mix: real pools are heavy in O-blood patients, who are the hardest to match.
   - Sensitisation, which removes arrows and lowers p for some patients.
   - The real p measured at Indian centres, which is the number our whole answer hinges on and which nobody has published to our knowledge. NOTTO's portal could measure it.
   - Pool size.

   Our code takes real families and arrows directly: replace `make_pool` with real data and everything downstream runs unchanged."

8. **"How confident are you in 0.82?"** (Simulation)
   "It's a point estimate from 20 simulated pools, read off a straight line between p = 0.9 and 0.8. So treat it as 'about 0.8 to 0.85', not three decimal places. The direction is robust: our earlier prototype, with a different, sensitisation-calibrated generator, gave about 0.73, and in both models picking by count falls below 2-way only somewhere between about 0.76 and 0.84. With more time we'd add confidence intervals across pools and a finer search for p*."
   (CIs and binary search are being researched in parallel. Update this answer if they land.)

9. **"Isn't more transplants always better? Why does picking by count lose?"** (Matching)
   "A 3-way ring is all-or-nothing: if any one of its three final tests fails, none of the three transplants happen. So its expected value is 3·p³, while a 2-way swap is worth 2·p². Below p = 2/3 the swap is worth more. And a count-maximising planner also uses up families in risky rings that could have been in safe swaps. At p = 0.6 that costs about 16% of expected transplants compared with just doing 2-way swaps."

10. **"Why is the 3-way gain exactly 0% at p = 0.6 and 0.5?"** (Simulation)
    "We predicted it before running. Below p = 2/3 a 3-ring is worth less than a 2-swap on the same families, so a failure-aware planner simply stops choosing 3-rings and becomes 2-way only. The sweep confirmed it: exactly 0.0%."

11. **"Why stop at 3? India has done longer exchanges."** (Lead)
    "Two reasons. Each extra family adds another test that must pass, so the value k·pᵏ shrinks fast as rings grow. And the number of candidate rings, and the solving effort, grows steeply. 3 is also the size the 2026 legal question is about. Longer rings are a one-line change to `find_rings` plus a fourth loop. We list it as an extension, not a claim."

12. **"Is greedy ever good enough?"** (Heuristics)
    "It's instant, but in 15 of 41 random 14-family pools it found fewer transplants than the exact answer. In one, seed 5, it got 3 where 6 were possible. Taking the most valuable ring first can block two rings that together are worth more. Same lesson as greedy knapsack."

13. **"What's the difference between your 0.89 tissue chance and p?"** (Generator)
    "Two different tests at two different times. The 0.89 is the early screening that decides whether an arrow exists in the pool at all: about 11% of unrelated pairs have a positive crossmatch. p is the chance that, once a ring is planned, the final test (and everything else on the day) still goes through. We sweep p because nobody knows it for India, and it's exactly what the policy hinges on."

14. **"What did AI do and what did you do?"** (a teammate who wrote their own file)
    Use the Section 6 slide wording. Give one concrete example of what you wrote yourself and one true example of AI being wrong and caught by the checks.

15. **"So should India allow 3-way swaps?"** (Lead, closing)
    "Our model says: allow them where final tests pass reliably, roughly above 80–85% in our simulation, and only with failure-aware selection that scores rings by expected transplants. Picking rings by raw count can do worse than not allowing 3-way at all. Before any rule, measure the real pass rate from NOTTO's portal. And this is a planning aid: clinicians and committees decide."

Backup questions (one line each):
- **"Your prototype said +21% at p = 1, now it's +10.7%. Why?"** Different generator: sensitisation-calibrated vs one fixed tissue chance. Same qualitative story, and that consistency is the reassuring part.
- **"Why 100 families × 20 pools?"** It is the standard size from the original prototype and runs in about 2 minutes. More pools tighten the estimate (see Q8).
- **"Complexity of find_rings?"** Brute-force nested loops, O(n³) worst case for 3-rings. The early arrow check and set lookups make it fast in practice (5,349 rings from a 100-family pool).
- **"What does a 3-way swap need logistically?"** Six operations (three donors, three recipients), typically scheduled together. This is our reason for a threshold above zero. (Domain claim from general kidney-exchange literature; verify before saying it.)

### Gaps
- Q5's 2% and 10% readings are my interpolations from the 6-point table, not computed by the team's code. Verify before using them.
- The claim that broken chains still deliver earlier transplants (Q6) reflects how the failure-aware literature models chains. I did not re-read that section of Dickerson et al. this session, so verify it.
- No figure found for the number of simultaneous surgeries required in Indian practice. The "six operations" line is a general domain claim to verify.

---

## 9. Draft: minute-by-minute run sheet and slide list

### Takeaway
Follow the rubric order exactly, give each presenter the criterion matching the file they wrote, put about 2:45 into the demo (the most memorable part), and rehearse to 9:00–9:15 so lag or applause cannot push the talk past 10:00.

### Cited Findings
- Rubric order and the ≥2 normal + 1 edge demo requirement. — [ATP-PresentationRequirements.pdf](../../ATP-PresentationRequirements.pdf)
- Roles: Lead (ilp, compare_solvers, main), Generator (pool), Matching (rings, demo), Heuristics (greedy, exact), Simulation (sweep). "Everyone can explain their own file out loud." — [SimplePlan.md](../../SimplePlan.md)
- The original plan's own talk-length cut lines: "One ring picture, one crossover chart, and the maths kept to the three formulas." — [docs/original_plan.md](../../docs/original_plan.md)
- Script and rehearse hand-offs; equal parts per presenter. — [Monash](https://www.monash.edu/student-academic-success/present-confidently/develop-an-oral-presentation/long-presentations-and-group-presentations), [Hamilton College](https://hamilton.edu/academics/centers/oralcommunication/guides/presenting-in-a-group)

### Inferences
**Run sheet** (presenters by role; 10:00 hard stop, rehearsal target 9:00–9:15):

| Time | Who | Criterion | Content | Hand-off line |
| --- | --- | --- | --- | --- |
| 0:00–0:20 | Lead | — | Title with the glass kidney (10 s). Empowerment promise: "In ten minutes you'll know, from one number, whether 3-way kidney swaps are worth allowing." | — |
| 0:20–1:20 | Lead | 1 Problem | Two families, mismatched blood, one swap; a third family only a ring can help. Legal timeline (SC Nov 2025 → Delhi HC May 2026 → NOTTO portal Aug 2026). The question in our words, plus input → output → measure, and the answer teased: "about 0.82". | "To make this solvable in seven weeks we had to simplify; [Generator] built the pool and chose those simplifications." |
| 1:20–2:20 | Generator | 2 Assumptions | Assumptions register (5–6 rows): simulated families, real Indian blood mix; one tissue chance 0.89; same p for every final test; rings ≤ 3; no altruist chains; maximise expected transplants, everyone equal. Columns: why, likely bias direction, how to relax. | "With the problem pinned down, we split it into pieces before writing any code. [Matching]." |
| 2:20–3:30 | Matching | 3 Decomposition | Course routine strip (Understand → Decompose → Pseudocode → Approach → Code → Test). Flowchart of 5 steps, one file per step. Pseudocode for `find_rings` / `best_from`. The 6-family example solved by hand (photo if available). Receipts: commit timeline, plan + pseudocode + checks committed before code. | "Step 4 picks the best rings, and that's where the algorithm choice matters. [Heuristics]." |
| 3:30–5:00 | Heuristics | 4 Algorithm | Ladder table: Brute force (nested loops for rings; take/skip recursion), Greedy (fast, wrong: 3 vs 5), Exact with a bound (right, explodes: ms → 0.3 s by 24 families), ILP (right and fast; NP-hard in general). "Like the knapsack lesson." Ring value k·pᵏ; 3p³ vs 2p² → p > 2/3 (predict). Proof: Exact = ILP on 100/100 pools. | "Enough slides. Let's run it. [Matching] drives, [Simulation] narrates." |
| 5:00–7:45 | Matching (driver) + Simulation (narrator) | 5 Demo | Normal case 1, Normal case 2, Edge case (Section 10). The final normal case ends on the Sweep view: p* ≈ 0.82 marked; count-picked line crosses below 2-way at ~0.84; 0% gain below 2/3 as predicted. "A chart shows in a second what a table hides." | "One more thing evaluators should know: how we used AI. [Speaker]." |
| 7:45–8:30 | a non-Lead teammate | 6 AI usage | The three-column slide; one "AI was wrong and our checks caught it" story; what I wrote myself. | "So what's the answer? [Lead]." |
| 8:30–9:15 | Lead | Close | Limits as "what would move p*" (two lines). The answer: allow 3-way rings above about 82% final-test success, choose rings by expected value never by count, measure p from NOTTO's portal first; clinicians decide. Promise kept. Thank you, then Q&A. | — |

**Slide list** (13 main + backups):
1. Title + promise (glass kidney background; "Should India allow 3-way kidney swaps?").
2. What is a swap: a 2-way picture and a 3-way ring (one picture, plain arrows).
3. Why now: three-date legal timeline + "the question in our words" + input/output/measure.
4. Criterion 2: assumptions register table (assumption | why | bias direction | how we'd relax).
5. Criterion 3: course routine strip + 5-step flowchart (one file and one owner per step).
6. Criterion 3: pseudocode snippet + hand-solved 6-family example + commit-timeline receipts.
7. Criterion 4: algorithm ladder table (approach | optimal? | speed | our role for it).
8. Criterion 4: why expected value: k·pᵏ; 3p³ vs 2p² ⇒ p > 2/3 (the prediction).
9. Criterion 4: proof, Exact = ILP on 100/100 pools (+ CI checks on every PR).
10. Criterion 5: demo title slide with the three labels (Normal 1 / Normal 2 / Edge), plus a hidden backup-video slide.
11. Result chart: three lines; p* ≈ 0.82; count line below 2-way under ~0.84; 0% below 2/3.
12. Criterion 6: AI usage (three columns + "AI was wrong" story).
13. Answer + "what would move p*" + "clinicians decide" + promise kept.

Backup slides (for Q&A only):
- B1 Runtime vs pool size (Exact, Greedy, ILP).
- B2 Prototype vs V2 robustness.
- B3 Threshold sensitivity (2%/5%/10%).
- B4 Greedy loses in 15/41 random pools.
- B5 Blood-group mix and 0.89 sources.
- B6 Legal and NOTTO sources.
- B7 Glossary (crossmatch, sensitisation, ring, chain).

### Gaps
- The team's actual presenter-to-role assignment and individual speaking strengths are unknown. Swap roles as needed, but keep "owner explains own criterion".

---

## 10. Draft: demo choreography (2 normal cases + 1 edge case)

### Takeaway
Use the 6-family worked example as Normal case 1 (greedy 3 vs exact 5, then the p = 0.6 flip). Use a random Lab pool and the precomputed 100-family sweep as Normal case 2 (proves it is not cherry-picked and lands the headline). Use a pool with no possible swaps as the Edge case (two O-blood patients, no O donor: correct answer zero, program does not crash). Each case gets a "predict, then run" beat.

### Cited Findings
- Worked example expected outputs: p = 1.0 Greedy (2,3,4) → 3, Exact (1,4)+(2,5,3) → 5; p = 0.6 best 1.44 vs count plan 1.37. — [simple_plan/INSTRUCTIONS.md](../../simple_plan/INSTRUCTIONS.md); printed by [kidney_swap/demo.py](../../kidney_swap/demo.py) with a "THE PUNCHLINE" section
- Web Demo view: "The 6-family worked example. Greedy vs Exact at p = 1.0 and 0.6." Lab: "Make any pool (same seed gives the same pool as `make_pool`), drag p, and watch 2-way, 3-way by count and 3-way by expected change live." Families slider 4–24, seed box, p slider 0.3–1.0. Sweep and Proof views show saved results. — [web/README.md](../../web/README.md), [web/index.html](../../web/index.html)
- Read-only runs this session (Python):
  - `make_pool(4, seed=0)` gives families (1: patient O, donor A), (2: patient A, donor B), (3: patient O, donor A), (4: patient A, donor B), with arrows {(1,2), (1,4), (3,2), (3,4)} and **zero rings**. Many other 4-family seeds also have zero rings (2, 3, 4, 7, 8, …).
  - `make_pool(14, seed=5)` at p = 1.0: greedy [(1, 3, 9)] = 3 transplants vs exact [(1, 12, 3), (8, 14, 9)] = 6.
  - Lab default (14 families, seed 3), values for 2-way / 3-way by count / 3-way by expected: p = 1.0: 4.0 / 5.0 / 5.0; p = 0.8: 2.56 / 2.82 / 2.82; p = 0.6: 1.44 / 1.37 / 1.44.

  — [kidney_swap/pool.py](../../kidney_swap/pool.py), [kidney_swap/exact.py](../../kidney_swap/exact.py)
- Code paths that make the edge case safe:
  - `IlpSolver.solve` returns `[]` when there are no rings ("pulp does not like empty problems").
  - `plan_value([])` is 0.
  - `run_sweep` sets gain to 0 when two_way is 0.
  - The web app shows "No rings" and "No rings in this plan".

  — [kidney_swap/ilp.py](../../kidney_swap/ilp.py), [kidney_swap/rings.py](../../kidney_swap/rings.py), [kidney_swap/sweep.py](../../kidney_swap/sweep.py), [web/app.js](../../web/app.js)
- The course's own edge-case list: "empty list, one item, exactly two equal items". — [34 Patterns_1.ipynb](<file:///Users/vasumitra/Library/Mobile Documents/com~apple~CloudDocs/IIMB/Sem-1/1 ATP/Programming_code/Orignal/34 Patterns_1.ipynb>)

### Inferences
**Normal case 1: the worked example** (≈60 s; Web Demo view, CLI `demo.py` as offline fallback)
1. Show the 6 families and the 7 rings. Narrator: "Seven possible rings. Greedy grabs the biggest first. Predict: how many transplants will it get?"
2. p = 1.0: Greedy (2,3,4) → 3; Exact (1,4)+(2,5,3) → 5. "Greedy's big ring blocked two rings that together help five people."
3. Drag p to 0.6: the best plan flips to two 2-way swaps (1.44 expected), while the count-picked plan is worth only 1.37. "When tests can fail, the big ring becomes a gamble."

**Normal case 2: a random pool, then the real experiment** (≈60 s; Lab, then Sweep)
1. Lab, 14 families. Ask an evaluator for a seed, or default to 5: "Different pool, same lesson: greedy 3, exact 6." Avoid letting evaluators pick very large pools; 14–16 families keeps the exact solver instant.
2. Drag p from 1.0 down to 0.6. The "3-way by count" line drops below "2-way" around p = 0.6 for the default seed 3 (1.37 vs 1.44).
3. Click to Sweep: "Now 100 families × 20 pools, solved with the ILP, about 2 minutes, precomputed." Point to p* ≈ 0.82 and the count line crossing below 2-way at ≈ 0.84. Then the predict-then-run payoff: "We predicted 3-rings stop paying below 2/3. The gain is exactly 0% at 0.6 and 0.5."

**Edge case: nobody can be helped** (≈30 s; Lab, 4 families, seed 0)
1. "Edge case: what if no swap is possible?" Families 1 and 3 have O-blood patients and A donors, and there is no O donor in the pool, so nobody can give to them. Arrows exist only into the A patients, and no loop closes.
2. Result: 0 rings, 0 transplants, every line at zero, no crash. "The correct answer is zero, and the program says so. These families aren't refused; they wait for the next round. It's also why O-blood patients are the hardest to match in real schemes."
3. Optional extra edge if time remains: the extreme-parameter case p = 0.5, where count-picked 3-way is −22% vs 2-way.

Second edge case to keep for Q&A (not demoed): the exact tie at p = 2/3, where 3p³ and 2p² are both 8/9. Floating point makes the 2-swap win by 2×10⁻¹⁶. That is why `compare_solvers` uses a tolerance. It is a good answer to "did you think about ties and rounding?".

**Choreography rules**
- One driver (hands on the laptop) and one narrator (talks to the room). The driver never talks and the narrator never touches the laptop.
- Every case opens with its on-screen label ("Normal case 1", and so on) and a one-line prediction.
- Preload all tabs (Demo, Lab at 14/seed 5, Lab at 4/seed 0, Sweep) before the slot to avoid load lag on the 8 MB 3D model.
- Bail-out: any hang over 10 s, switch to the pre-recorded 2:30 video. The narrator keeps talking over it unchanged.
- Rehearse that the JS Lab reproduces the Python numbers above for seeds 0 (n = 4), 3 and 5 (n = 14). The README says seeds match, but verify on the presentation laptop and browser.

### Gaps
- I did not open the web app in a browser this session, so the exact Lab display (labels, whether Lab uses Exact or Greedy for the plan lines, the empty-state wording for zero rings) is inferred from code and README. Click through it in rehearsal.
- Whether the Demo view lets the audience drag p continuously, or only toggles between 1.0 and 0.6, was not verified.

---

## 11. Draft: submission-package checklist

### Takeaway
"Submit full code and documentation for evaluation" means the evaluator should be able to:
- reproduce every number from a clean clone with one command each;
- find each of the six rubric criteria documented in one place;
- see who did what, including AI.

Several items exist already. The gaps are the AI statement, a single design file, a frozen submission tag, and a few loose ends in the repo.

### Cited Findings
- Reproducibility commands exist:
  - `uv sync`
  - `uv run python simple_plan/checks/check_all.py`
  - `uv run python kidney_swap/main.py` ("prints the table and p*, and saves the chart")
  - `uv run python web/export_results.py` (about 3 minutes)

  — [README.md](../../README.md), [SimplePlan.md](../../SimplePlan.md), [web/README.md](../../web/README.md)
- The repo has `results/sweep.png`, `web/data/results.js` (crossover, comparison, `"mismatches": 0`), and a GitHub Pages deploy workflow. — repo listing, [.github/workflows/pages.yml](../../.github/workflows/pages.yml)
- Loose ends seen this session:
  - PR #9 (charts.py) is still open. — `gh pr list`
  - The local `main` branch is behind origin (it lacks the PR #10 merge). — `git branch`, `git log`
  - No `AI_LOG.md` or AI statement. — repo listing
  - `main.py` says "about a minute", while the saved sweep took 140 s. — [kidney_swap/main.py](../../kidney_swap/main.py), [web/data/results.js](../../web/data/results.js)
  - `ATP-PresentationRequirements.pdf` is untracked in the working tree. — `git status`
- The original plan's promised deliverables: package, test suite, CLI and demo, results pack, "the answer", a design file ("Problem statement, assumptions register, dated flowchart and pseudocode, algorithm justification"), an AI usage log, the deck with three timed rehearsals. — [docs/original_plan.md](../../docs/original_plan.md)
- Model licences: kidney-shell CC BY-NC 4.0 (Sketchfab) and kidney-right CC BY 4.0 (NIH HRA), credited on the page. — [web/README.md](../../web/README.md)
- Universities advise keeping AI outputs and drafts to show the development of your own ideas. — [Loughborough](https://www.lboro.ac.uk/students/handbook/assessments/assessment-information/generative-ai/)

### Inferences
**Submission checklist**

Code
- [ ] Merge or close PR #9; all role PRs merged; `main` up to date.
- [ ] Tag the submission commit (e.g. `v1.0-submission`) and submit the tag link plus a zip of that tag.
- [ ] `check_all.py` green on a fresh clone (`uv sync` first). Paste the output into the docs.
- [ ] `main.py` re-run on the tagged commit; `results/sweep.png` and `web/data/results.js` regenerated from the same commit. Correct the "about a minute" comment, or note the measured time.
- [ ] Top-level README "How to run" (4 commands) and "What each file does" (owner by role).

Documentation (one file per rubric criterion, or one `docs/DESIGN.md` with six headed sections)
- [ ] 1 Problem statement in our own words (input, output, measure, the question, why now).
- [ ] 2 Assumptions register (assumption | why | bias direction | how to relax), plus the deferred list.
- [ ] 3 Decomposition: flowchart image, pseudocode (link INSTRUCTIONS.md), hand-solved example (photo if available), commit and PR timeline with dates, and the one-line note about the V2 repo import and the October prototype spike.
- [ ] 4 Algorithm choice: ladder table, complexity notes (find_rings O(n³) worst case; exact exponential; NP-hard with 3-rings, matching with 2), correctness evidence (100/100), timing table or chart.
- [ ] 5 Demo cases: the three cases with exact inputs (worked example; Lab 14/seed 5 and 14/seed 3; Lab 4/seed 0) and expected outputs, so the evaluator can replay them.
- [ ] Results: the sweep table, p* ≈ 0.82, count-vs-expected finding, predict-then-run at 2/3, robustness vs the prototype, limitations ("what would move p*").
- [ ] 6 AI usage statement (Section 6 draft) + `AI_LOG.md` (dates, tool, task, what we kept, what we changed, how we verified, one true error caught).
- [ ] Team contributions table by role (who owns which file, who presented what).
- [ ] Sources list (legal, NOTTO, Agrawal 2014, Saidman 2006, Abraham et al. 2007, Dickerson et al. 2019) and asset licences (3D models).

Talk assets
- [ ] Deck PDF (with backup slides) in the repo or submission.
- [ ] Demo backup video (2–3 min) on laptop, USB and cloud; link in the docs.
- [ ] Live site URL working (GitHub Pages), plus local-server instructions as a fallback.

Hygiene
- [ ] No personal data (all families simulated; say so in the README).
- [ ] Decide whether to commit the rubric PDF; it is currently untracked.
- [ ] Commit messages and PRs stay free of AI attribution lines per team rule. The disclosure lives in the AI statement instead.

### Gaps
- The course's required submission format (zip vs repo link vs LMS upload; report length; notebook vs repo) is unknown. Confirm with the instructor.
- Whether evaluators will run the code themselves is unknown. Assume they might, and keep the README to four commands.
