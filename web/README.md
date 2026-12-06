# web/

The DonorBridge web app: a live, clickable version of the project for the talk.
It is a [Next.js](https://nextjs.org) site, hosted on Vercel.

| Page | What it does |
| --- | --- |
| `/` Home | A glass 3D kidney (look at it with the pointer to light up the inside), then three cards: the problem, how it works, and the answer. Ends on a ring of cards to explore. |
| `/problem-statement` | The problem in our own words, one screen per section: swaps, rings, blood groups, and the one question we answer. |
| `/assumptions` | Everything we assumed (cards, the blood mix with an India / USA switch, the blood rules, one shared p), and the rules every plan must follow. |
| `/decomposition` | How we broke the problem into small steps before coding: flowcharts that open full screen and step through box by box. |
| `/how-it-works` | How the program gets from families to an answer: the five steps (one file each), the four ways to pick a plan, the take-or-skip search tree, Big-O timings, two checks that agree, and the three demo cases. |
| `/demo` | The 6-family worked example. Greedy vs Exact at p = 1.0 and 0.6. |
| `/lab` | Make any pool (same seed gives the same pool as `make_pool`), drag p, and watch 2-way, 3-way by count and 3-way by expected change live. |
| `/answer` | The verdict, one screen at a time: drag p to see whether 3-way rings are worth allowing, and why the bar is 5%. |
| `/sweep` | The headline result from `main.py` (100 families x 20 pools, ILP) and the crossover p. |
| `/realistic` | Realistic (Saidman-style) pools: p* next to our simple pools, our counts next to Saidman et al. (2006) Table 6, and the 3-way gain at each p for both. |
| `/ai-usage` | Where we used AI in this project, and where we did not. |
| `/credits` | The team. |

Live at **https://donorbridge.vasumitragajbhiye.com**.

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

The Vercel project is **donor-bridge-v2**, and the domain `donorbridge.vasumitragajbhiye.com` is attached to it
(Project → Settings → Domains). Keep the domain on this project: a project that is not linked to the
GitHub repo never gets new pushes, so the live site would stop updating.

## Files

| File | What it is |
| --- | --- |
| `app/layout.jsx` | The frame around every page: title, fonts, and `Shell` |
| `app/page.jsx` and `app/<page>/page.jsx` | One file per page (see the table above) |
| `app/icon.svg`, `favicon.ico`, `apple-icon.png` | The browser tab and home-screen icons (Next.js finds them by name) |
| `app/opengraph-image.png`, `twitter-image.png` | The picture shown when the link is shared; the share text is in `app/layout.jsx` |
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
| `data/results.json` | The saved numbers most pages show (Home, Problem statement, Assumptions, How it works, Answer, Sweep, Realistic) |

three.js is pinned to 0.147.0 (the version the glass kidney was made with). Newer versions renamed
parts the kidney's shaders use, so update it only together with `lib/KidneyScene.js`.

## When the Python code changes

Run this from the project folder (about 5 minutes), then commit `web/data/results.json`:

```bash
uv run python web/export_results.py
```

If a rule changes in `kidney_swap/`, change it in `lib/kidney.js` too. The Proof page's "Re-check in browser" button tells you if the two copies disagree.
