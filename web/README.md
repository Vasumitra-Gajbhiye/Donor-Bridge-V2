# web/

The DonorBridge web app: a live, clickable version of the project for the talk.

| View | What it does |
| --- | --- |
| Home | A glass 3D kidney (look at it with the pointer to light up the inside), then the idea in four steps: swap, ring, risk, answer. Ends on the one-line takeaway. |
| Demo | The 6-family worked example. Greedy vs Exact at p = 1.0 and 0.6. |
| Lab | Make any pool (same seed gives the same pool as `make_pool`), drag p, and watch 2-way, 3-way by count and 3-way by expected change live. |
| Sweep | The headline result from `main.py` (100 families x 20 pools, ILP) and the crossover p. |
| Proof | Exact vs ILP on 100 pools, plus a button that re-checks every pool with the browser's own copy of the code. |

## Open it

Live site: https://vasumitra-gajbhiye.github.io/Donor-Bridge-V2/ (deployed from `main` by `.github/workflows/pages.yml`).

To run it on your own machine:

Serve the folder and open it (the 3D model can't load from a double-clicked file):

```bash
uv run python -m http.server 8000 --directory web
```

Then open http://localhost:8000. It needs internet for three.js and the fallback font. Apple devices show SF Pro (the system font); other devices show Inter.

## Files

| File | What it is |
| --- | --- |
| `index.html`, `style.css`, `app.js` | The page, its look, and everything that moves |
| `kidney3d.js` | The glass kidney, drawn with three.js: circuit traces etched in the glass show where you look, blood pulses run through the vessels and pyramids, and the word behind it bends through the glass |
| `models/kidney-shell.glb` | The outside (shell, adrenal gland, vessels, ureter): "Kidney" by lissiecowley on Sketchfab, CC BY-NC 4.0. Non-commercial use only; credited on the page |
| `models/kidney-right.glb` | The inside (renal pyramids): NIH Human Reference Atlas, right kidney v1.3, CC BY 4.0; credited on the page |
| `kidney.js` | A JavaScript copy of `pool.py`, `rings.py`, `greedy.py` and `exact.py` (including Python's random number generator, so seeds match) |
| `export_results.py` | Runs the real sweep and comparison in Python and saves them to `data/results.js` |
| `data/results.js` | The saved numbers the Sweep and Proof views show |

## When the Python code changes

Run this from the project folder (about 3 minutes), then reload the page:

```bash
uv run python web/export_results.py
```

If a rule changes in `kidney_swap/`, change it in `kidney.js` too. The Proof view's "Re-check in browser" button tells you if the two copies disagree.
