# Frontend redesign for DonorBridge: honest critique, best-in-class references, and a "no-limits" concept

Scope: the `web/` app on branch `simple/ui` (commit 28ce3a8), the course's presentation rubric, and current (Dec 2026) library, licence and accessibility facts. Repo files are cited with relative links from this notes folder. "Observed" means I saw it in a local run (`uv run python -m http.server 8765 --directory web`, Chrome, viewport 1385×662) on 2 Dec 2026. No repo file was modified.

Story facts used throughout (from the repo): 6-family worked example (Greedy takes ring (2,3,4) = 3 transplants; Exact takes (1,4)+(2,5,3) = 5 at p = 1.0; at p = 0.6 two swaps worth 1.44 beat the count-picked plan worth 1.37) — [simple_plan/INSTRUCTIONS.md](../../simple_plan/INSTRUCTIONS.md). Sweep (100 families × 20 pools, ILP, 140 s): 3-way gain by expected value is +10.7% at p 1.0, +7.5% at 0.9, +4.3% at 0.8, +1.1% at 0.7, 0% at 0.6/0.5; by count it is +10.7%, +4.1%, −2.5%, −9.1%, −15.7%, −22.2%; crossover p* = 0.8226 — [web/data/results.js](../../web/data/results.js).

---

## 1. Current state: what works, what confuses a first-time viewer, how clearly it answers the question, and the performance / mobile / accessibility / demo-day risks

### Takeaway
The current app is visually ambitious and already answer-first ("Three-way kidney swaps · Only while p > 0.82"), with a real JS port of the Python solvers and a solver-agreement proof — a strong base. But it is organised as a product website (Home / Demo / Lab / Sweep / Proof), not as the 10-minute argument the rubric grades; it depends on three CDNs and a 9.4 MB of uncompressed 3D geometry; the "live site" currently returns 404; several text tokens fail WCAG contrast; the Lab view clips at laptop/projector heights; and the headline p* = 0.82 is shown with more precision than a 0.1-step sweep supports.

### Cited Findings
**What exists**
- Five views: Home (glass 3D kidney, then four scroll steps "swap, ring, risk, answer", a one-line takeaway, and a 3D card carousel), Demo (6-family example, Greedy vs Exact at p = 1.0 and 0.6), Lab (any pool by seed, drag p, compare 2-way / 3-way by count / 3-way by expected / greedy), Sweep (main.py headline result and crossover), Proof (Exact vs ILP on 100 pools plus an in-browser re-check) — [web/README.md](../../web/README.md), [web/index.html](../../web/index.html).
- `kidney.js` is a JavaScript copy of `pool.py`, `rings.py`, `greedy.py` and `exact.py`, including Python's random-number generator so seeds match; `export_results.py` runs the real sweep and comparison in Python and writes `data/results.js` — [web/README.md](../../web/README.md).
- Python's `exact.py` already uses a branch-and-bound bound (`most_we_could_add`) to skip branches that cannot beat the best plan found so far — [kidney_swap/exact.py](../../kidney_swap/exact.py) (lines 5, 22, 70–72). The JS port mirrors it (`mostWeCouldAdd`) — [web/kidney.js](../../web/kidney.js).
- Saved comparison: 100 pools × 10 families × 2 p-values, 0 mismatches between Exact and ILP — [web/data/results.js](../../web/data/results.js).
- Hero copy: "Three-way kidney swaps", "Should India allow them?", "Only while p > 0.82", "p = chance a final test passes" — [web/index.html](../../web/index.html) lines 49–63.
- Step 4 copy: "Pick rings by expected transplants, not by count." with facts "Loses transplants below p 0.84" and "3-way adds 5%+ only above p 0.82" — [web/index.html](../../web/index.html) lines 117–131.

**How clearly it answers the research question**
- The sweep only has six p-values (1.0, 0.9 … 0.5); p* = 0.8226 sits between p = 0.8 (+4.28%) and p = 0.9 (+7.48%), i.e. it is a straight-line interpolation between two grid points; the "below 0.84" count-loss figure is similarly interpolated between +4.10% (0.9) and −2.48% (0.8) — [web/data/results.js](../../web/data/results.js). No spread across the 20 pools is stored or shown (only means per p) — same file (keys: `p, two_way, three_by_count, three_by_expected, gain_by_count, gain_by_expected`).
- Observed: the Sweep chart puts p on a reversed x-axis (1.0 on the left falling to 0.5), labels the crossover "p 0.82" in small red text, and the 5% bar is a faint dashed line.

**What confuses a first-time viewer (observed + code)**
- A 2.3-second intro splash plays before anything is usable (click to skip; skipped under reduced motion) — [web/app.js](../../web/app.js) (`setTimeout(finishIntro, REDUCE_MOTION ? 0 : 2300)`).
- Navigation labels are the team's internal words (Demo, Lab, Sweep, Proof) rather than the questions a viewer has — [web/index.html](../../web/index.html) lines 34–40.
- The jargon "final test / crossmatch", "expected transplants", "by count vs by expected" and "5% bar" are introduced in one sentence each; the policy-relevant contrast (count vs expected) only appears in step 4 — [web/index.html](../../web/index.html).
- Demo and Lab graphs are a rotating pseudo-3D canvas (`Graph3D`, drag to rotate) — [web/app.js](../../web/app.js) lines 148–206. Observed: at 1385×662 the Lab's side panels are cut off (the p slider is half hidden and the fourth policy row, Greedy, is off-screen), and the ring carousel overlaps the graph stage.

**Performance and dependencies**
- Three CDN dependencies at runtime: Google Fonts (Inter, JetBrains Mono), and three.js 0.147.0 plus `examples/js` GLTFLoader and RoomEnvironment from jsDelivr — [web/index.html](../../web/index.html) lines 8–11, 339–341. The README says "It needs internet for three.js and the fallback font" — [web/README.md](../../web/README.md).
- three.js removed the `examples/js` folder in r148 (add-ons only as ES modules in `examples/jsm`) — [three.js forum](https://discourse.threejs.org/t/the-examples-js-directory-will-be-removed-with-r148/45349); the UMD builds `build/three.js`/`three.min.js` were deprecated from r150 and removed around r160 — [three.js forum](https://discourse.threejs.org/t/build-three-js-depreciation/53915). So the site is pinned to the last release where its loading approach works.
- Models: `kidney-shell.glb` 8,078,492 bytes (Sketchfab exporter, 12 meshes, 0 textures, no compression extension, ~256k VEC3 accessor elements i.e. positions + normals); `kidney-right.glb` 1,547,360 bytes (Babylon/Maya exporter, 24 meshes, 0 textures, no compression) — measured from the GLB headers of [web/models/](../../web/models/). All the weight is uncompressed geometry.
- `kidney3d.js` caps devicePixelRatio at 2, has a `visible` flag, and honours a `reduceMotion` option — [web/kidney3d.js](../../web/kidney3d.js) lines 160–167, 452–453, 531.

**Live-site / demo-day risk**
- As of 2 Dec 2026, `https://vasumitra-gajbhiye.github.io/Donor-Bridge-V2/` returns HTTP 404 (checked with curl). The Pages workflow only deploys `web/**` on pushes to `main` — [.github/workflows/pages.yml](../../.github/workflows/pages.yml) — and the five UI commits are on `simple/ui`, not on `main` (`git log main..simple/ui`).
- The only global keyboard shortcut is Escape → home; there is no next/previous-section key, speaker notes, or fallback mode — [web/app.js](../../web/app.js) (router section).

**Mobile**
- One breakpoint at 820 px switches the whole app to a single column, hides the scroll cue and resizes hero words; one at 1100 px rearranges panels — [web/style.css](../../web/style.css) lines 379–410.

**Accessibility**
- Reduced motion: CSS kills animations/transitions, the card tilt is disabled and the intro is skipped — [web/style.css](../../web/style.css) lines 412–415, [web/app.js](../../web/app.js).
- Colour tokens on the #030304 background (my calculation from the CSS values): `--ink` 18.6:1, `--ink-2` (64% white) 7.6:1, `--red` #ff3b2f 5.8:1, `--ink-3` (38% white) 3.2:1, `--ink-4` (16% white) 1.4:1 — tokens from [web/style.css](../../web/style.css) lines 11–21. `--ink-3` is used for the 12 px uppercase `.micro` labels and axis labels; `--ink-4` for the model credits — [web/style.css](../../web/style.css) lines 42, 141. WCAG 1.4.3 requires 4.5:1 for normal text — [W3C Understanding 1.4.3](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- The kidney and backdrop canvases are `aria-hidden`; the Demo and Lab graph canvases have no text alternative in the HTML — [web/index.html](../../web/index.html) lines 17, 52, 179, 245.

**Rubric fit**
- The course rubric grades: (1) problem statement, (2) assumptions, (3) decomposition — "pseudocode or flowchart, done before you started coding", (4) choice of algorithm and justification, (5) demo on "at least 2 normal cases and 1 edge case", (6) AI usage; 10-minute slot; a UI is optional — [ATP-PresentationRequirements.pdf](../../ATP-PresentationRequirements.pdf).

### Inferences
- **What works and should survive:** answer-first hero; the monochrome + single red accent identity; the four-step "swap → ring → risk → answer" spine; the risk slider with k·p^k; Greedy-vs-Exact on the 6-family example; the Proof view (rare and impressive for an undergrad project); seed-exact parity between Python and JS.
- **Biggest content gap:** the site does not map onto the rubric. There is no Assumptions view, no Decomposition (pseudocode/flowchart) view, no explicit "edge case" demo, and no AI-usage slot, so presenters would have to leave the site for slides. A redesign should make the site *be* the rubric.
- **Biggest honesty gap:** "0.82" (two decimals) is an interpolation over a 0.1-step grid with no uncertainty. A targeted backend change (finer p grid 0.75–0.90 in 0.01 steps, and per-pool values to draw a band) would make the climax chart defensible in Q&A.
- **Biggest risk:** the 404 live site plus three CDNs. Over venue Wi-Fi, an 8 MB + 1.5 MB geometry download and CDN scripts could leave a blank hero for the first minute of the talk.
- The rotating pseudo-3D graph looks good but costs legibility: rotating arrows change length and overlap; for a projector, a flat, stable layout with the 6 families in fixed places reads faster.
- `--ink-3` at 3.2:1 will wash out further on a projector (projector "black" is never truly black), so most labels in the current UI will be hard to read from the back of a classroom.

### Gaps
- I could not view the live site (404) or test on a phone, a real projector, or Safari/Firefox; mobile findings come from CSS only.
- I did not measure load time on a slow network or profile frame rate; the 3D cost is inferred from file size, not measured.
- I did not audit with a screen reader.

---

## 2. Best-in-class references, with links and what to borrow from each

### Takeaway
The pieces that make viewers say "wow" all do the same three things: put a concrete, playable thing in front of you before any explanation (Nicky Case), make every number in the text live and linked to the picture (Bret Victor, Distill), and ask the viewer to predict before revealing (NYT "You Draw It"). Product-site polish (Apple, Awwwards winners) is the finish, not the substance. Existing kidney-exchange explainers are plain — that is DonorBridge's opening.

### Cited Findings
**Explorable explanations**
- Bret Victor, *Explorable Explanations* (2011): "reactive documents" whose numbers readers drag to change assumptions and watch conclusions update; "explorable examples" with many linked representations updating together; blue/underlined text signals adjustable values while still reading as prose; goal: text as "an environment to think in" — [worrydream.com/ExplorableExplanations](https://worrydream.com/ExplorableExplanations/).
- Nicky Case's process: start with a question the audience cares about, posed as a story (*Evolution of Trust*) or a game (*Parable of the Polygons*); start "on the ground" with something the reader does (Polygons opens with dragging shapes; Trust with playing opponents); climb the ladder of abstraction linking ideas with "BUT"/"THEREFORE", add a plot twist every few minutes; end with an open question and a sandbox — [blog.ncase.me/how-i-make-an-explorable-explanation](https://blog.ncase.me/how-i-make-an-explorable-explanation/). Pieces: [ncase.me/polygons](https://ncase.me/polygons/), [ncase.me/trust](https://ncase.me/trust/). "Sandbox mode" as a named pattern — [blog.ncase.me/explorable-explanations-4-more-design-patterns](https://blog.ncase.me/explorable-explanations-4-more-design-patterns/).
- Distill, *Communicating with Interactive Articles* (2020): helpful techniques are animation for state transitions/uncertainty/causality; unit visualisations (each mark a person) that make data feel like lives; in-browser simulations; prediction prompts like NYT "You Draw It", which Kim et al. found improved recall (showing others' predictions did not necessarily help); details-on-demand; segmenting with play/pause/scrub. Risks: interactive articles are "closer to building a website than writing a blog post"; only a fraction of readers interact; accessibility is an open challenge; web tech breaks archives within years. Zhi et al. found better comprehension with slideshow layouts than vertical scroll — [distill.pub/2020/communicating-with-interactive-articles](https://distill.pub/2020/communicating-with-interactive-articles/).

**Scrollytelling / data journalism**
- The Pudding: Scrollama (IntersectionObserver-based scroll triggers) — [pudding.cool/process/introducing-scrollama](https://pudding.cool/process/introducing-scrollama/); responsive best practices (use matchMedia to update rather than rebuild charts; keep CSS media queries and JS in sync) — [pudding.cool/process/responsive-scrollytelling](https://pudding.cool/process/responsive-scrollytelling/); `position: sticky` as the simpler modern pattern — [pudding.cool/process/scrollytelling-sticky](https://pudding.cool/process/scrollytelling-sticky/); comparison of six libraries — [pudding.cool/process/how-to-implement-scrollytelling](https://pudding.cool/process/how-to-implement-scrollytelling).
- NYT "You Draw It" (reader draws the line before seeing the data) — cited as the canonical prediction interaction by [Distill](https://distill.pub/2020/communicating-with-interactive-articles/); example piece: [nytimes.com/interactive/2015/05/28/upshot/you-draw-it…](https://www.nytimes.com/interactive/2015/05/28/upshot/you-draw-it-how-family-income-affects-childrens-college-chances.html).

**Product / motion sites**
- Apple-style scroll sequences map scroll position to a frame index drawn on a fixed canvas, so the animation plays forwards and backwards with the scroll — [CSS-Tricks](https://css-tricks.com/?p=308477); Apple reportedly swaps in a static image on small/slow devices — [Builder.io](https://builder.io/blog/3d-gsap).
- Awwwards Site of the Year 2025: the Lando Norris site by OFF+BRAND. (Glasgow studio), which also won a Developer Award — [awwwards.com/sites/lando-norris](https://www.awwwards.com/sites/lando-norris), [Codrops studio story, Aug 2026](https://tympanus.net/codrops/2026/08/17/creativity-at-enterprise-scale-without-compromise-the-offbrand-story/). A case study notes it splits content into "On Track" vs "Off Track" and uses cursor-reactive blob overlays in neon taken from the helmet design — [DesignRush](https://www.designrush.com/best-designs/websites/lando-norris-website-design). (I found no official Awwwards announcement page; the badge is on Awwwards' own listing.)

**Kidney-exchange explainers**
- University of Glasgow "kidney exchange game" (from the group behind UK matching research): intro page shows a labelled 3-way cycle (d1→r2, d2→r3, d3→r1), then staged pages "A simple game", "A harder game", "An even harder game", "Real world programmes"; the intro itself has no interaction and no mention of crossmatch failure — [dcs.gla.ac.uk/…/kidney_exchange_game](https://www.dcs.gla.ac.uk/research/algorithms/IP-MATCH/kidney_exchange_game). The real-world page notes the UK scheme often has 200+ pairs per matching run — [real-world.html](https://www.dcs.gla.ac.uk/research/algorithms/IP-MATCH/kidney_exchange_game/real-world.html).
- NYT, "60 Lives, 30 Kidneys, All Linked" (Kevin Sack, 18 Feb 2012): NKR "Chain 124", 30 donors, 30 recipients, 17 hospitals in 11 states, four months of lockstep coordination — [NBC News reprint](https://www.nbcnews.com/id/wbna46448895), [Longform](https://longform.org/posts/60-lives-30-kidneys-all-linked).
- 2012 Economics Nobel (Roth and Shapley, "stable allocations and the practice of market design"); the Academy's poster and NPR's lay explanation use the incompatible-donor swap as the example — [KVA poster PDF](https://www.kva.se/app/uploads/2026/02/EconomicSciencesPrize_poster2012.pdf), [NPR transcript](https://www.npr.org/transcripts/162921984); popular info page: [nobelprize.org](https://www.nobelprize.org/prizes/economic-sciences/2012/popular-information/).
- Simulators, not explainers: UNOS SimUNet (DonorNet offer simulation) — [UNOS PDF](https://www.UNOS.org/wp-content/uploads/1-page-SimUnet.pdf); MIT Transplant AI simulation dashboard for allocation policies — [transplants.mit.edu/simulation](https://transplants.mit.edu/simulation).

### Inferences
What to borrow, concretely (links are the references to study; the "borrow" lines are my design recommendations):
- **Bret Victor** ([essay](https://worrydream.com/ExplorableExplanations/); also [Up and Down the Ladder of Abstraction](https://worrydream.com/LadderOfAbstraction/)): make p a draggable number *inside the sentence* "3-way swaps pay off only while p > **0.82**"; dragging it re-colours the chart, the ring diagrams and the 1,000-futures rain at once. One variable, many linked views.
- **Parable of the Polygons / Evolution of Trust** ([polygons](https://ncase.me/polygons/), [trust](https://ncase.me/trust/)): open with the viewer *doing* the matching (6 families) before any theory; use a "plot twist" structure — "you found 4 transplants… BUT the computer finds 5… BUT if tests fail, the computer's 5 is worse than your 4." That twist *is* the research finding.
- **Bartosz Ciechanowski** ([ciechanow.ski](https://ciechanow.ski/)): many small figures, each with one control, building up step by step; crisp vector diagrams over decoration. Borrow the discipline: each beat introduces exactly one new control.
- **Red Blob Games** ([redblobgames.com](https://www.redblobgames.com/), e.g. [A* introduction](https://www.redblobgames.com/pathfinding/a-star/introduction.html)): algorithm state shown on the same picture the reader already understands (the frontier coloured on the map). Borrow: show the branch-and-bound search *on the family graph*, not in a separate abstract tree only.
- **Distill** ([article](https://distill.pub/2020/communicating-with-interactive-articles/)): unit visualisation — 100 dots = 100 families, lit red when they get a kidney; prediction prompt before the reveal; slideshow/stepper beats for the talk (their cited evidence favours step layouts for comprehension) and scroll only for the self-guided submitted version.
- **The Pudding** ([responsive scrollytelling](https://pudding.cool/process/responsive-scrollytelling/), [sticky](https://pudding.cool/process/scrollytelling-sticky/)): sticky graphic + stepping text, update-not-rebuild on resize; this is the pattern for the "read it yourself" mode.
- **VisuAlgo / Python Tutor** ([visualgo.net](https://visualgo.net/), [pythontutor.com](https://pythontutor.com/)): step controls (first / back / play / forward / last) and highlighting the currently executing code line next to the data structure. Borrow for the "under the hood" beat with the team's real `exact.py`.
- **Apple product pages** ([technique](https://css-tricks.com/?p=308477)): scroll- or keypress-scrubbed sequences that play backwards cleanly; static fallback on weak devices. Borrow for the kidney hero → "ring of three families" transition.
- **Awwwards SOTY 2025 (Lando Norris / OFF+BRAND.)** ([site page](https://www.awwwards.com/sites/lando-norris)): one strong brand colour from the subject itself, cursor-reactive hero, bold content split. Borrow: a single red "blood/kidney" accent that literally flows along arrows when a transplant happens; keep cursor-reactivity to the hero only.
- **Glasgow kidney exchange game** ([link](https://www.dcs.gla.ac.uk/research/algorithms/IP-MATCH/kidney_exchange_game)): staged difficulty (simple → harder → hardest). Beat it by (a) comparing the player's answer with the optimal solver live and (b) adding crossmatch failure, which Glasgow's intro never mentions — that is DonorBridge's unique angle.
- **NYT "60 Lives, 30 Kidneys"** ([reprint](https://www.nbcnews.com/id/wbna46448895)): the human hook — each arrow is a person's kidney and a surgery that must happen in lockstep. Borrow the "lockstep" framing to explain why a 3-ring is fragile (all three surgeries at once, all three final tests must pass).

### Gaps
- I did not analyse Linear ([linear.app](https://linear.app/)), Stripe ([stripe.com](https://stripe.com/)), Vercel ([vercel.com](https://vercel.com/)), Reuters Graphics ([reuters.com/graphics](https://www.reuters.com/graphics/)) or FT Visual Journalism pages in this session; any "what to borrow" for them would be from memory, so I have left them out.
- FWA 2025–2026 winners and Awwwards SOTY 2026 (if announced) were not found.
- I found no existing explainer that visualises crossmatch failure in exchange rings, which suggests (but does not prove) DonorBridge's failure-aware angle is novel for a public explainer.
- NKR and UNOS public "how paired donation works" pages were not reviewed beyond the SimUNet PDF.

---

## 3. Redesign concept: information architecture, 3–6 signature interactions, visual language

### Takeaway
Rebuild the site as a **presentable explorable**: seven chapters that are literally the rubric (Problem → Assumptions → Decomposition → Algorithm → Demo incl. edge case → Answer → AI use & limits), stepped with a clicker in the talk and scrollable when submitted. Keep five signature interactions, each tied to one claim: **Play the matcher**, **1,000 futures**, **Night-before failure** (the edge case), **Predict p\*** (You-Draw-It reveal), and **Watch the search** (branch-and-bound + real-code trace). Audience-phone mode and the pool-size / blood-group-O views are optional extras.

### Cited Findings
- Rubric items and the "2 normal + 1 edge case" demo requirement — [ATP-PresentationRequirements.pdf](../../ATP-PresentationRequirements.pdf).
- Nicky Case's structure (concrete start → ladder of abstraction with "BUT/THEREFORE" twists → sandbox ending) — [blog.ncase.me](https://blog.ncase.me/how-i-make-an-explorable-explanation/).
- Prediction-before-reveal improved recall (Kim et al., via Distill); unit visualisations make data feel like real lives; step layouts beat vertical scroll for comprehension in Zhi et al. — [Distill](https://distill.pub/2020/communicating-with-interactive-articles/).
- The night-before re-solve, fairness for hard-to-match patients (incl. group O), and India-vs-US pool mixes were in the original plan but deferred — [SimplePlan.md](../../SimplePlan.md) ("Deferred"), [docs/original_plan.md](../../docs/original_plan.md) lines 68, 136, 149.
- `exact.py` has a real branch-and-bound bound to visualise — [kidney_swap/exact.py](../../kidney_swap/exact.py).
- Audience-mode infrastructure limits: Supabase Realtime Free = 200 concurrent connections, 100 messages/s, 2 M messages/month — [Supabase quotas](https://supabase.com/docs/guides/realtime/quotas), [pricing](https://supabase.com/docs/guides/realtime/pricing); Cloudflare Durable Objects (what PartyKit runs on) free tier since Apr 2025 = 100k requests/day, ops fail with an error past the limit — [Cloudflare changelog](https://developers.cloudflare.com/changelog/2025-04-07-durable-objects-free-tier/), [DO pricing](https://developers.cloudflare.com/durable-objects/platform/pricing).

### Inferences

#### 3a. Information architecture (one page, seven chapters, ~10 minutes)
Each chapter = a sticky "stage" (one big visual) + 2–5 "beats". Presenter presses → to advance a beat; the URL hash records chapter/beat so a refresh lands in the same place.

| # | Chapter (rubric item) | Time | Stage and beats | Signature interaction |
|---|---|---|---|---|
| 0 | Cold open | 0:20 | Compressed glass kidney; one sentence: "Every transplant in a swap ring needs its final test to pass — the night before." Answer chip: "3-way swaps: worth it only while p > 0.82". | Cursor-reactive kidney (keep, lighter) |
| 1 | Problem (1) | 1:30 | Two families can't give to their own patient → swap → three-family ring. Then the 6-family board. | **Play the matcher** |
| 2 | Assumptions (2) | 0:45 | Cards: simulated families; India blood-group mix; one tissue-pass chance; same p for every final test; rings ≤ 3; no chains/altruists. Each card shows "what we'd need to relax it". | Toggle cards (static is fine) |
| 3 | Decomposition (3) | 1:00 | The 5-step pipeline (make pool → draw arrows → find rings → pick rings → sweep p) as a flowchart that *is* clickable: each node opens the pseudocode written first and the matching Python file side by side. | Flowchart ↔ code |
| 4 | Algorithm choice (4) | 1:45 | Greedy (fast, 3) vs Exact (5) on the same board; why Exact is exact (branch-and-bound) and why ILP for 100 families; Proof: 100/100 agree. | **Watch the search** |
| 5 | Demo: 2 normal + 1 edge (5) | 2:15 | Normal 1: 6 families at p = 1.0. Normal 2: seeded 14-family pool at p = 0.7, all four policies. Edge: tap an arrow → final test fails the night before → ring collapses → re-solve. Explain risk with **1,000 futures**. | **Night-before failure**, **1,000 futures** |
| 6 | The answer | 1:30 | Audience predicts where 3-way stops paying; reveal the sweep (finer grid + band across pools); count vs expected lines; unit view of 100 families. | **Predict p\*** |
| 7 | AI use, limits, sandbox (6) | 0:55 | Where AI helped (incl. the frontend); limits (simulated data, no clinical rules); the Lab as an open sandbox for Q&A. | Sandbox (current Lab, fixed) |

Self-guided version (for submission): the same chapters scroll with sticky stages (Pudding pattern); every beat also has a short caption so it reads without a presenter.

#### 3b. Signature interactions — evaluated (keep the strongest five)
1. **Play the matcher (KEEP — opener).** The 6 families as patient/donor pair glyphs with blood-group letters; all 17 possible donations drawn faint. The presenter (or a volunteer) taps rings to build a plan; clashes flash. Counter shows "Your plan: 4 transplants". Press → : Greedy animates its pick (2,3,4) = 3; Exact animates (1,4)+(2,5,3) = 5. Twist 1: "the computer beats you". Then flip p to 0.6: the same plans re-score live (1.37 vs 1.44) — twist 2: "now the 3-way plan is *worse* than two simple swaps". This is the entire research finding in 90 seconds on a toy example. Precedent: Glasgow's staged game, improved by a live solver comparison and failure.
2. **1,000 futures (KEEP — explains "expected transplants").** Take the chosen plan; run 1,000 simulated nights: each final test passes with probability p; a ring goes ahead only if all its tests pass. Each future drops as a dot into a histogram of "transplants that actually happened". The running mean converges to k·p^k summed over rings (the number the solver optimises). Slider p re-rains. Replaces the current bar-only risk step with something visceral and honest about randomness. Cheap: pure JS, deterministic seeded RNG for rehearsal.
3. **Night-before failure (KEEP — the rubric's edge case).** Tap any arrow in the chosen plan: its final test fails; the whole ring greys and "breaks"; the affected families pulse; press R to re-solve on the remaining pool (JS port: remove arrow → `findRings` → exact solve) and show how many pairs are recovered. Contrast 2-way (one failure loses 2) vs 3-way (one failure loses 3). Grounded in the deferred "night-before re-solve" from the original plan; small backend add (a `resolve_after_failure` function) would let Python confirm the same numbers.
4. **Predict p\* (KEEP — climax).** Before the sweep appears, the x-axis is shown with the 5% line; the presenter (or audience phones) drags a marker to "where you think 3-way stops paying". Then the curve draws in, the crossover lands at ~0.82, and the count-picked curve dives below zero near 0.84. Distill's evidence on You-Draw-It recall makes this the most defensible "wow". Needs the finer p grid and a per-pool band to look as precise as it claims.
5. **Watch the search (KEEP, compact — algorithm justification).** On the 6-family example (7 rings), grow the take/skip tree of `exact.py` live: each node lights the rings taken on the family board (Red Blob pattern); branches cut by `most_we_could_add` turn grey with a "pruned: can't beat 5" tag; a side panel highlights the real Python line executing (Python Tutor pattern). Show node counts: with bound vs without. Recommended implementation: record the trace from the *real* Python with `sys.settrace` in an export script (like `export_results.py`) and replay it — guaranteed to be the team's code, no runtime risk.
6. **Audience participation via QR (OPTIONAL, build last).** Phones open `/vote`, each submits a p* guess (or plays the matcher); the big screen shows a live dot-plot of guesses before the reveal. Free tiers are ample for a class (Supabase: 200 concurrent, 100 msg/s). High wow but depends on venue Wi-Fi and phones; must degrade to "presenter enters a guess" with no network.
7. **Pool-size slider (OPTIONAL).** One hospital (~10 pairs) → state → national pool (100+): 3-way gain grows with pool size. Strong policy message for India, but needs a new sweep over n (backend change) — good as a sandbox extra, not core.
8. **Who gets left out — blood group O (OPTIONAL).** Unit view: patients who never get a kidney, coloured by blood group; O patients dominate because O donors can give to all but O patients can only receive O. Powerful but it is a new research claim the backend does not measure yet (fairness was deferred) — only add if the Python measures it.
9. **Code tracer via Pyodide (NOT for the talk).** Running the real Python in-browser is possible but adds a large download and can't run PuLP's ILP (see §4); the recorded-trace approach in #5 delivers the same "real code" message without the risk. Offer Pyodide only in the sandbox, self-hosted.

#### 3c. Visual language
- **Keep:** near-black stage, one red accent (blood/kidney), thin white lines, SF/Inter typography — it is distinctive and already projector-friendly in spirit.
- **Fix:** raise every text token to ≥ 4.5:1 (drop the 38% and 16% greys; use ~70% minimum) and graphics/arrows to ≥ 3:1; stage text ≥ 24 px at 1080p, labels ≥ 16 px; no letter-spaced 12 px uppercase for anything the audience must read.
- **Semantic colour, used identically everywhere:** white outline = family pair; faint grey = "could donate"; solid white = chosen ring; red pulse travelling along an arrow = a transplant happening; amber = final test pending; dashed grey + crack = test failed; blood-group letter always inside the pair glyph. Two policies always drawn the same way (expected = white, count = red), as now.
- **Motion with meaning only:** motion shows causality (kidney flows along arrows; a failed test propagates round its ring; the plan re-solves), never decoration. Durations short (≤ 600 ms per beat) so the presenter is never waiting.
- **Flat, fixed layouts for graphs:** replace the rotating pseudo-3D graph with a stable 2D layout (families in fixed positions for the 6-family example; force layout settled once for random pools) so the audience's eyes can track the same family across beats.
- **3D used once:** the kidney is the cold-open and transitions (it can "dissolve" into the six families) — then the story stays 2D for clarity.
- **A light "daylight" theme** toggle for bright rooms where a projector's black becomes grey.

### Gaps
- I did not find studies on audience-participation success rates in classroom presentations; the risk assessment for QR mode is my judgement.
- Timings per chapter are estimates; they need a rehearsal.
- I did not verify that the O-blood-group exclusion effect appears in this model's simulated pools; it must be measured before being shown.

---

## 4. Tech stack: options compared and one recommendation

### Takeaway
Recommend **Vite + Svelte 5 + three.js (current, ES modules, bundled) + GSAP (timelines, ScrollTrigger, Flip, DrawSVG — free since April 2025) + small D3 modules (scales, shapes, force) rendering to SVG/Canvas 2D**, keeping the JS solver port plus a Python-recorded trace, deployed to GitHub Pages *and* run locally offline. If time before the talk is short, apply the same ideas to the existing vanilla-JS app (bundle assets, compress models, add presenter mode) rather than rewriting.

### Cited Findings
- **GSAP licence:** Webflow's Standard "No Charge" licence, effective 30 Apr 2025, covers commercial use and "All of GSAP" including formerly Club-only plugins (SplitText, MorphSVG); it is proprietary (not MIT; Webflow keeps the IP) and prohibits using GSAP in no-code visual animation builders that compete with Webflow; Webflow can terminate on non-compliance and revise terms, but prior versions stay under the terms they shipped with — [gsap.com standard licence](https://gsap.com/community/standard-license/), [Webflow announcement](https://webflow.com/blog/gsap-becomes-free).
- **Motion (motion.dev):** MIT-licensed; works in vanilla JS, React and Vue; `scroll()` drives scroll-linked animations and uses the browser's ScrollTimeline where supported — [motion.dev](https://motion.dev/), [scroll docs](https://motion.dev/docs/scroll).
- **Theatre.js:** latest listed release v0.7.0 (10 Aug 2023); README still says 1.0 is "around the corner"; development reportedly moved to a private repo — [Theatre.js releases](https://www.theatrejs.com/docs/0.5/releases), [GitHub](https://github.com/theatre-js/theatre), [bestofjs](https://bestofjs.org/projects/theatrejs).
- **cosmos.gl:** MIT, GPU force layout and rendering (simulation in shaders), v3 moved to luma.gl/WebGL 2 and added a GPU collision force; joined OpenJS Foundation as incubating; does not work on Android devices lacking `OES_texture_float` — [GitHub](https://github.com/cosmosgl/graph), [OpenJS v3 post](https://openjsf.org/blog/cosmos-gl-v3), [OpenJS intro](https://openjsf.org/blog/introducing-cosmos-gl).
- **three.js loading:** `examples/js` removed in r148; UMD builds removed around r160; modern use is ES modules (bundler or importmap with `three/addons/`) — [forum](https://discourse.threejs.org/t/the-examples-js-directory-will-be-removed-with-r148/45349), [forum](https://discourse.threejs.org/t/cdn-es6-module-import-requires-importmap-vanilla-js/68353).
- **Astro:** Cloudflare acquired The Astro Technology Company (announced 16 Jan 2026); Astro stays open source and host-agnostic — [Cloudflare blog](https://blog.cloudflare.com/astro-joins-cloudflare/), [press release](https://www.cloudflare.com/press/press-releases/2026/cloudflare-acquires-astro-to-accelerate-the-future-of-high-performance-web-development/); The New Stack notes the risk of corporate ownership of frameworks — [The New Stack](https://thenewstack.io/cloudflare-acquires-team-behind-open-source-framework-astro/).
- **Pyodide:** current docs are for version 314.0.8 (new version scheme); the core download is `pyodide.js`, `pyodide.asm.wasm`, `python_stdlib.zip`, `pyodide-lock.json`; it can be self-hosted from any static server with the right WASM MIME type (even `python -m http.server`); the full distribution is over 200 MB — [Pyodide docs](https://pyodide.org/en/stable/usage/downloading-and-deploying.html). A release note summary says 314.0 vendors ssl/sqlite3 at the cost of a bigger initial download — [secondary summary](https://fooqux.com/article/5738) (unverified against the blog).
- **PuLP/HiGHS in the browser:** PuLP's HiGHS backend runs HiGHS through an executable — [Debian source of pulp/apis/highs_api.py](https://sources.debian.org/src/python-pulp/2.7.0%2Bdfsg-4/pulp/apis/highs_api.py) — so it would not run in Pyodide as-is; HiGHS itself has WASM builds for JS (`highs` on npm, LP-format input) — [highs-js](https://github.com/coder0xff/highs-js), [npm](https://npmjs.com/package/highs).
- **Realtime:** Supabase Realtime Free (200 concurrent, 100 msg/s, 2 M msgs/month, 256 KB broadcast payload; supabase-js auto-reconnects) — [quotas](https://supabase.com/docs/guides/realtime/quotas), [limits](https://supabase.com/docs/guides/realtime/limits); PartyKit joined Cloudflare and runs on Durable Objects (free tier since Apr 2025) — [Cloudflare blog](https://blog.cloudflare.com/cloudflare-acquires-partykit), [changelog](https://developers.cloudflare.com/changelog/2025-04-07-durable-objects-free-tier/).
- **Hosting:** the repo already deploys `web/` to GitHub Pages via Actions on push to `main` — [.github/workflows/pages.yml](../../.github/workflows/pages.yml).

### Inferences
**Option comparison (for a 5-person team whose code must be explainable):**

| Option | Wow ceiling | Learning curve / explainability | Offline/bundling | Verdict |
|---|---|---|---|---|
| Vanilla JS + three.js (current) | High (already) | Lowest concepts, but 74 KB single IIFE is hard for teammates to navigate | Needs vendoring; three.js stuck at r147 unless moved to ES modules | Best *if* time is very short: harden, don't rewrite |
| **Vite + Svelte 5** | High | Components look like HTML + a `<script>`; reactive state ("when p changes, everything using p updates") is Bret Victor's reactive document in code — easy to explain | Vite bundles everything (three, fonts, models) into `dist/`; no CDN | **Recommended** |
| Astro (+ Svelte islands) | High for scrolly article | Adds a second concept (islands) on top of Svelte | Static output, good | Good for the self-guided article; overkill as a presenter deck |
| React / Next.js | Highest ecosystem (react-three-fiber, visx, Motion for React) | Hooks/JSX/server components are the steepest to explain; Next's server features unused on a static site | Fine with static export | Not worth the curve here |
| SvelteKit (adapter-static) | Same as Svelte | Adds routing/file conventions | Fine | Only if multiple pages (e.g. `/vote`) are wanted |

**Recommended stack and why:**
- **Vite + Svelte 5:** smallest mental model for students coming from Python; one component per signature interaction (`PlayTheMatcher.svelte`, `ThousandFutures.svelte`, `NightBefore.svelte`, `PredictP.svelte`, `WatchTheSearch.svelte`) mirrors the team's "one file, one owner" rule in `kidney_swap/`.
- **GSAP** for the presenter timeline: every beat is a labelled position on a timeline, so → / ← play forwards/backwards deterministically; ScrollTrigger reuses the *same* timelines for the scroll version; Flip for re-solve layout changes; DrawSVG for arrows drawing in. Free incl. all plugins; the only restriction (competing no-code builders) does not apply. Fallback if the team wants pure open source: **Motion** (MIT), which also has scroll and sequence APIs. Skip Theatre.js (stale since 2023).
- **Graphs and charts:** SVG via `d3-scale`, `d3-shape`, `d3-force` (settle the layout once, then freeze it) for ≤ 30 nodes — crisp on projectors, accessible (each node can carry a `<title>`/label), and animatable by GSAP. Canvas 2D for the 100-family unit view and the 1,000-futures rain. **Do not use cosmos.gl / sigma.js / react-force-graph**: they solve thousands-of-nodes problems the project does not have, and cosmos.gl fails on some Android GPUs.
- **three.js** from npm (current release, ES modules) for the kidney only; compressed models (see §5).
- **Python ↔ browser:** keep `kidney.js` (instant interactivity) + the existing parity check; add a Python export step that records `exact.py` execution traces with `sys.settrace` to JSON for "Watch the search". Treat **Pyodide** as an optional sandbox feature only (self-hosted), never on the critical path; the ILP stays in Python (PuLP can't call HiGHS in-browser; highs-js exists if ever needed).
- **Realtime (optional):** Supabase Realtime broadcast channel — no server code, generous free tier for a classroom; PartyKit/Durable Objects is a fine alternative if the team prefers Cloudflare. Either must be optional at runtime.
- **Hosting:** keep GitHub Pages (add `npm ci && npm run build` to the workflow and upload `dist/`), and present from the laptop's local build so the talk never depends on the internet.
- **How the team explains it (rubric item 4/6):** "The Python code is the source of truth. The website is a viewer: a copy of our rules in JavaScript makes it instant, a test proves the copy agrees with Python on 100 pools, and the search animation is a recording of our real Python running."

### Gaps
- I did not verify current Svelte 5, Vite, React or Observable Plot versions/licences in this session (all widely MIT, but not re-checked).
- Firebase and Liveblocks were not researched; no comparison data for them.
- Pyodide 314 core download size was not found in the docs I read; it needs measuring before any Pyodide feature is committed to.
- The presentation date is unknown; if it is within days, the "harden, don't rewrite" path is the safer recommendation.

---

## 5. Demo-day resilience, presenter mode, projector contrast, performance budget, reduced motion, accessibility

### Takeaway
Make the talk work with Wi-Fi off: bundle every asset, compress the kidney ~5–10× (meshopt + quantisation, preserving node names), add a service worker, and present from a local build. Add a real presenter mode (keyboard/clicker beats, speaker-notes window, safe mode without WebGL, a pre-recorded video fallback). Fix contrast and target sizes to WCAG 2.2 AA and give every canvas a live text equivalent.

### Cited Findings
- **Current offline status:** three.js and fonts load from CDNs; the README says the app needs internet — [web/index.html](../../web/index.html), [web/README.md](../../web/README.md). The live URL is 404 today (curl, 2 Dec 2026).
- **Model compression:** glTF-Transform CLI offers `meshopt`, `draco` and `optimize` (e.g. `gltf-transform optimize in.glb out.glb --compress draco --texture-compress webp`) and recommends `gltf-transform inspect` first — [gltf-transform.dev/cli](https://gltf-transform.dev/cli), [npm](https://www.npmjs.com/package/@gltf-transform/cli). One forum report: meshopt shrank a model from 1.6 MB to 290 KB; Draco needs a decoder and caused problems on some iPhones in three.js; `optimize` can change node hierarchy — [Babylon.js forum](https://forum.babylonjs.com/t/about-the-gltf-transform-tool/49116) and search summary of community guides (anecdotal).
- `kidney3d.js` looks up parts by node/mesh names `Object_12`, `Object_13`, `Object_11`, `Object_9` — [web/kidney3d.js](../../web/kidney3d.js) lines 17–19.
- **Presenter-mode precedent:** reveal.js speaker view opens a separate window (S key) with per-slide notes, the next-slide preview, elapsed time, wall-clock time and an optional pacing timer (green on track / red behind); notes live in `<aside class="notes">` — [revealjs.com/speaker-view](https://revealjs.com/speaker-view).
- **Apple-style fallback:** swap heavy animations for a static image on small/slow devices — [Builder.io](https://builder.io/blog/3d-gsap).
- **WCAG 2.2 additions relevant here:** 2.5.8 Target Size (Minimum) — 24×24 CSS px (AA); 2.4.11 Focus Not Obscured (Minimum) (AA); 2.5.7 Dragging Movements — a single-pointer, non-drag alternative for any drag (AA) — [W3C: What's new in WCAG 2.2](https://www.w3.org/WAI/standards-guidelines/wcag/new-in-22/). Contrast 1.4.3 (4.5:1 text) — [W3C](https://www.w3.org/WAI/WCAG22/Understanding/contrast-minimum.html).
- **Existing a11y basics:** reduced-motion handling in CSS/JS and in the kidney scene; `:focus-visible` outline; carousel keyboard handling; `role="status"` tooltip — [web/style.css](../../web/style.css) lines 38, 412–415; [web/app.js](../../web/app.js); [web/kidney3d.js](../../web/kidney3d.js).
- Distill flags accessibility of interactive articles as an open challenge — [Distill](https://distill.pub/2020/communicating-with-interactive-articles/).

### Inferences
**Offline / resilience checklist (in priority order)**
1. Merge/deploy so the public URL works (or stop advertising it) — today it 404s.
2. Bundle everything: three.js from npm, self-hosted font files, models, data; zero third-party requests. Verify with DevTools "Offline" ticked.
3. Compress models: run `gltf-transform inspect`, then `meshopt` + quantisation (avoid `optimize`'s join/flatten steps or re-map names, because the code finds parts by `Object_9/11/12/13`); target ≤ 1.5 MB total for the hero. Draco only if tested on the actual presenting laptop's browser.
4. Service worker that precaches the whole build (PWA), so a teammate's laptop that loaded the site once works offline too.
5. Present from `localhost` on the presenting laptop; carry a second laptop and a USB stick with the build.
6. Record a 60–90 s screen capture of every signature interaction; a key (e.g. V) swaps the live stage for the local video at the same beat — the "safe" fallback.

**Presenter mode**
- Keys: → / Space / PageDown = next beat; ← / PageUp = previous (most presentation clickers send these keys — verify with the team's clicker); 1–7 = jump to chapter; B = blank screen; S = open speaker window; F = safe mode (no WebGL, static hero image, reduced animation); R = reset the current demo; T = light/dark theme.
- Speaker window (reveal.js pattern): current beat notes, next beat preview, a 10-minute pacing timer per chapter (budgets from §3a), synced to the audience window via `BroadcastChannel` (same browser, works offline).
- Determinism: every demo uses fixed seeds and scripted taps so rehearsal equals performance; the Lab sandbox is clearly separated for Q&A.
- Performance budget (suggested): first meaningful paint < 1.5 s from local disk; ≤ 2 MB transferred for the hero; 60 fps on the presenting laptop at the projector's resolution; WebGL paused when the kidney is off-screen (the `visible` flag exists — make sure the render loop honours it everywhere).
- Projector: test at 1280×720 and 1366×768 (Lab already clips at 1385×662); default to the dark theme only after checking the room; keep the light theme one key away.

**Accessibility (WCAG 2.2 AA basics for the redesign)**
- Contrast: all text ≥ 4.5:1 (large ≥ 3:1), arrows/markers ≥ 3:1 (1.4.11); remove the 38%/16% greys for anything readable (credits included).
- Every canvas/SVG stage gets a visually hidden, `aria-live="polite"` sentence that updates per beat (e.g. "Exact picks swap 1–4 and ring 2→5→3: 5 transplants; at p = 0.6 this plan is worth 1.37").
- Play-the-matcher, arrow-failure taps and the p marker must work by keyboard and by single click (2.5.7): Tab to a ring/arrow, Enter to select; p adjustable with arrow keys (native `<input type="range">`).
- Targets ≥ 24×24 px (2.5.8); sticky header must not cover focused items (2.4.11).
- Reduced motion: replace the rain and tree growth with instant end states plus a step counter; keep the existing CSS kill-switch.
- Don't use colour alone: failed tests are dashed + cracked, not only grey; count vs expected lines differ in dash pattern as well as colour.

### Gaps
- I did not measure how much meshopt/quantisation actually shrinks these two specific models; the 5–10× target is extrapolated from one anecdote and the fact that both files are uncompressed, texture-free geometry.
- I did not verify current service-worker tooling (e.g. a Vite PWA plugin) versions in this session.
- I found no source on projector contrast behaviour; the light-theme advice is practical judgement.
- Which keys the team's clicker sends is unknown.

---

## 6. Licensing: the Sketchfab kidney (CC BY-NC 4.0) and the NIH Human Reference Atlas model (CC BY 4.0)

### Takeaway
Classroom use and a non-commercial GitHub Pages site are very likely within CC BY-NC 4.0, but NC is ambiguous, blocks any later commercial reuse (a startup pitch, a paid portfolio), and conflicts with a permissive code licence if one is ever added. The cleaner path is to use only CC BY 4.0 Human Reference Atlas kidney geometry (or a self-made stylised kidney), and to make the attribution actually readable.

### Cited Findings
- The shell is "Kidney" by lissiecowley on Sketchfab, CC BY-NC 4.0, "Non-commercial use only; credited on the page"; the inner pyramids are the NIH Human Reference Atlas right kidney v1.3, CC BY 4.0 — [web/README.md](../../web/README.md); model page: [sketchfab.com/3d-models/kidney-3aef…](https://sketchfab.com/3d-models/kidney-3aef2741ea754fb486451292b87e159a).
- Credits are rendered as 11 px text in `--ink-4` (16% white, ≈1.4:1 contrast on the background) — [web/index.html](../../web/index.html) line 64, [web/style.css](../../web/style.css) line 141.
- CC defines NonCommercial as "not primarily intended for or directed towards commercial advantage or monetary compensation"; interpretation varies and courts have the final say — [CC wiki: NonCommercial interpretation](https://wiki.creativecommons.org/NonCommercial_interpretation). Not all educational uses are automatically non-commercial, and CC offers no "educational use only" licence — [CC wiki FAQ](https://wiki.creativecommons.org/wiki/If_the_OER_is_licensed_CC-BY-NC_(or_CC-BY-NC-SA),_does_that_mean_that_it_can_only_be_used_for_educational_purposes%3F).
- All objects in the HuBMAP/HRA CCF 3D Reference Object Library are CC BY 4.0, with versioned GLB downloads — [CCF 3D Reference Library](https://hubmapconsortium.github.io/ccf/pages/ccf-3d-reference-library.html). NIH 3D hosts HRA kidney entries marked CC-BY: female left/right kidneys [3DPX-020967](https://3d.nih.gov/entries/3DPX-020967), [3DPX-020968](https://3d.nih.gov/entries/3DPX-020968), male left kidney [3DPX-021001](https://3d.nih.gov/entries/3DPX-021001).
- The repo has no LICENSE file (checked 2 Dec 2026).

### Inferences
- **Current use is probably fine** for a university course submission and a free public page, provided attribution stays.
- **Concerns:** (1) NC travels with the asset — if the team later reuses the site for anything commercial (a competition with prize money, a startup deck, paid freelance portfolio), the shell model must come out; (2) if the team adds an MIT/Apache licence to the repo, the `models/kidney-shell.glb` file must be explicitly excluded, or the licence statement becomes misleading; (3) attribution at 1.4:1 contrast is arguably not "reasonable to the medium" — move credits to a readable footer/credits chapter with title, author, source link, licence link and "modified (combined, re-materialised)" notice.
- **Better options, in order:** (a) use the HRA kidney models (CC BY 4.0) for the outer shape as well as the pyramids — one licence, attribution only, and anatomically sourced; (b) build a stylised low-poly kidney in Blender (own work, tiny file, no licence questions) and keep HRA pyramids inside; (c) keep the Sketchfab shell but only after (2)/(3) are handled.
- Whichever model is used, compress it (§5) — licence clean-up and the 8 MB problem can be solved in the same step.

### Gaps
- I did not confirm whether the HRA kidney GLBs include an outer capsule/cortex mesh suitable as a glass shell (vs internal structures only); this must be checked by downloading from the HRA library.
- I did not read the Sketchfab model page's own terms beyond the licence label in the repo.
- This is not legal advice; for certainty the team could ask the institute's library/copyright office.
