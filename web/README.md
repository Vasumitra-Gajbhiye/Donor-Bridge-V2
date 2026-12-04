# web/

The DonorBridge web app: a live, clickable version of the project for the talk.
It is a [Next.js](https://nextjs.org) site, hosted on Vercel.

| Page | What it does |
| --- | --- |
| `/` Home | A glass 3D kidney (look at it with the pointer to light up the inside), then the idea in four steps: swap, ring, risk, answer. Ends on the one-line takeaway. |
| `/how-it-works` | How the program works, in the order of the talk (rubric items 2 to 5): assumption cards that flip to show measured effects, the five steps (one file each), the four solvers, the take-or-skip search tree, Big-O timings, two checks that agree, and the three demo cases. |
| `/demo` | The 6-family worked example. Greedy vs Exact at p = 1.0 and 0.6. |
| `/lab` | Make any pool (same seed gives the same pool as `make_pool`), drag p, and watch 2-way, 3-way by count and 3-way by expected change live. |
| `/sweep` | The headline result from `main.py` (100 families x 20 pools, ILP) and the crossover p. |
| `/proof` | Exact vs ILP on 100 pools, plus a button that re-checks every pool with the browser's own copy of the code. |
| `/left-out` | Who gets no transplant: one square per family of a 100-family pool, 2-way vs 3-way, and the O-donor bound (most left-out families are O patients with non-O donors). |
| `/realistic` | Realistic (Saidman-style) pools: our transplant counts next to the published Saidman et al. (2006) Table 6, and how the crossover p moves when some patients are highly sensitised. |
| `/backups` | Back-ups inside 3-way rings: the 3-way gain at each p when a failed ring can fall back to its hidden 2-way swap, next to the headline gain. |
| `/timing` | Big-O meets reality: milliseconds per solve for Greedy, Exact and the ILP as pools grow from 10 to 100 families (log scale), and where Exact becomes too slow. |
| `/night-before` | The night before surgery: one final test fails in the 6-family example, a ring is cancelled and the freed families re-solve; then 1,000 random nights for that plan, and simulated nights against our k × p^k formula on the 20 sweep pools. |

Old links like `/#lab` still work: they jump to `/lab`.

## Run it on your own machine

You need Node.js 20 or newer. From the project folder:

```bash
cd web
npm install      # first time only
npm run dev      # then open http://localhost:3000
```

`npm run build` makes the same production build Vercel makes; run it before pushing to catch errors.

## Deploying on Vercel

One-time setup (repo admin): in Vercel, **Add New → Project**, import this repo, and set
**Root Directory** to `web`. Vercel finds Next.js by itself; no other settings are needed.
After that, every push to `main` goes live, and every pull request gets its own preview link.

## Files

| File | What it is |
| --- | --- |
| `app/layout.jsx` | The frame around every page: title, fonts, and `Shell` |
| `app/page.jsx`, `app/demo/`, `app/lab/`, `app/sweep/`, `app/proof/`, `app/left-out/`, `app/realistic/`, `app/backups/`, `app/timing/`, `app/night-before/` | One file per page |
| `app/globals.css` | The look of the whole site |
| `components/Shell.jsx` | What stays on screen between pages: intro, top bar, turning pool behind the glass, tooltip |
| `components/View.jsx` | The box each page sits in; shows it (and plays its entrance) once the intro has gone |
| `components/Carousel.jsx` | The 2.5D turning ring of cards |
| `components/PoolGraphCanvas.jsx` + `lib/PoolGraph.js` | A pool drawn as a turning 3D ring of families |
| `components/how/` | The pieces of the How it works page (assumption cards, five-step pipeline, timeline, solver ladder, search tree, checks, demo cases) |
| `components/home/` | The pieces of the home page (hero, drawings, risk slider, answer chart, explore) |
| `components/SpringNumber.jsx`, `SegmentedSwitch.jsx`, `RingCard.jsx`, `DrawnPath.jsx`, `hooks.js` | Small shared pieces |
| `components/LineChart.jsx` | A small line chart (optional log scale) for the newer pages |
| `lib/kidney.js` | A JavaScript copy of `pool.py`, `rings.py`, `greedy.py` and `exact.py` (including Python's random number generator, so seeds match) |
| `lib/KidneyScene.js` | The glass kidney, drawn with three.js: circuit traces etched in the glass show where you look, blood pulses run through the vessels and pyramids, and the word behind it bends through the glass |
| `lib/motion.js` | The spring and the one animation loop everything shares |
| `lib/results.js` | Reads `data/results.json` for the pages |
| `public/models/kidney-shell.glb` | The outside (shell, adrenal gland, vessels, ureter): "Kidney" by lissiecowley on Sketchfab, CC BY-NC 4.0. Non-commercial use only; credited on the page |
| `public/models/kidney-right.glb` | The inside (renal pyramids): NIH Human Reference Atlas, right kidney v1.3, CC BY 4.0; credited on the page |
| `export_results.py` | Runs the real sweep, comparison, left-out summary, realistic-pool benchmark, back-up sweep, solver timings and night-before simulation in Python and saves them to `data/results.json` |
| `data/results.json` | The saved numbers the Home, Sweep, Proof, Left-out, Realistic, Back-ups, Big-O and Night-before pages show |

three.js is pinned to 0.147.0 (the version the glass kidney was made with). Newer versions renamed
parts the kidney's shaders use, so update it only together with `lib/KidneyScene.js`.

## When the Python code changes

Run this from the project folder (about 5 minutes), then commit `web/data/results.json`:

```bash
uv run python web/export_results.py
```

If a rule changes in `kidney_swap/`, change it in `lib/kidney.js` too. The Proof page's "Re-check in browser" button tells you if the two copies disagree.
