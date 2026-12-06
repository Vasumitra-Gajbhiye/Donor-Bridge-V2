<div align="center">

# DonorBridge

**Should India allow three-way kidney swaps?**<br>
A simulation, three solvers and a live website that give one clear answer.

[**Open the live site →**](https://donorbridge.vasumitragajbhiye.com)

![Python 3.11](https://img.shields.io/badge/Python-3.11-3776AB?logo=python&logoColor=white)
![Next.js](https://img.shields.io/badge/Next.js-16-000000?logo=nextdotjs&logoColor=white)
![three.js](https://img.shields.io/badge/three.js-3D-000000?logo=threedotjs&logoColor=white)
![Vercel](https://img.shields.io/badge/Hosted_on-Vercel-000000?logo=vercel&logoColor=white)
![License: MIT](https://img.shields.io/badge/License-MIT-lightgrey)

<a href="https://donorbridge.vasumitragajbhiye.com"><img src="docs/images/home.png" alt="DonorBridge home page: Three-way kidney swaps, only while p > 0.82, with a glass 3D kidney" width="900"></a>

</div>

---

## The question

Many patients who need a kidney have a relative who wants to donate but **doesn't match**.
Two such families can **swap** donors. Three families can form a **ring**: A's donor gives to B, B's to C, and C's to A.

Most Indian swaps are 2-way (92% of exchanges, Kute et al. 2025). Three-way rings could help more people. The catch is that **every transplant needs a final test the night before**, and if any one test in a ring fails, the whole ring is cancelled. A bigger ring has more tests that can fail.

So we asked: **how reliable do those final tests need to be for 3-way rings to be worth it?**

## The answer

> **Allow 3-way rings only while p > 0.82**, where *p* is the chance that one final test passes.
> Above that, rings add at least 5% more transplants. Below it, the gain fades to nothing.

Average expected transplants in a pool of 100 families (20 random pools per row):

| p (test passes) | 2-way only | 3-way, picked for p | Gain |
| :-: | :-: | :-: | :-: |
| 1.0 | 43.5 | 48.2 | **+10.7%** |
| 0.9 | 35.2 | 37.9 | **+7.5%** |
| 0.8 | 27.8 | 29.0 | +4.3% |
| 0.7 | 21.3 | 21.5 | +1.1% |
| 0.6 | 15.7 | 15.7 | 0% |

**A surprise along the way:** if you choose rings by *count* (as if every test passes), 3-way swaps start **losing** transplants below p ≈ 0.84.
Planning has to take failure into account, or the bigger rings do harm.

## How it works

1. **Make a pool** of simulated families, with India's blood-group mix and a random tissue match.
2. **Draw arrows.** Family A points to family B if A's donor can give to B's patient.
3. **Find rings.** List every 2-family swap and 3-family ring.
4. **Pick the best plan.** No family is used twice. Each ring is worth `size × p^size`, its expected transplants.
5. **Sweep p** from 1.0 down to 0.5 and find where the 3-way gain drops below 5%.

The plan is picked by three solvers: **Greedy** (fast, not always best), **Exact** (tries every take-or-skip choice) and an **ILP** (integer linear programming, used for the big runs). A JavaScript copy of the model runs live in your browser.

**Why we trust the numbers**

- Exact and ILP give the same answer on **100 out of 100** test pools.
- On realistic pools built the way Saidman et al. (2006) built theirs, our counts land within about 3% of the paper's published table.
- The browser copy uses Python's own random-number method, so the same seed gives the same pool in both.

<div align="center">
<img src="docs/images/lab.png" alt="The Pool lab page: sliders for families, seed and p, a 3D ring of families, and the expected transplants for each method" width="900">
<br><sub>The <b>Lab</b>: build any pool, drag <i>p</i>, and watch each method's plan change live.</sub>
</div>

## Explore the site

| Page | What you'll find |
| --- | --- |
| [Home](https://donorbridge.vasumitragajbhiye.com) | A glass 3D kidney and the whole idea in four steps |
| [Problem statement](https://donorbridge.vasumitragajbhiye.com/problem-statement) | Swaps, rings and blood groups, explained from scratch |
| [Assumptions](https://donorbridge.vasumitragajbhiye.com/assumptions) | What we simplified, and how much each choice matters |
| [Decomposition](https://donorbridge.vasumitragajbhiye.com/decomposition) | How the problem breaks into five small programs |
| [How it works](https://donorbridge.vasumitragajbhiye.com/how-it-works) | The solvers, the search tree, Big-O timings and the checks |
| [Demo](https://donorbridge.vasumitragajbhiye.com/demo) | A 6-family worked example: Greedy against Exact |
| [Lab](https://donorbridge.vasumitragajbhiye.com/lab) | Build your own pool and solve it live in the browser |
| [Answer](https://donorbridge.vasumitragajbhiye.com/answer) · [Sweep](https://donorbridge.vasumitragajbhiye.com/sweep) | The verdict, and the numbers behind it |
| [Realistic](https://donorbridge.vasumitragajbhiye.com/realistic) | The same test on realistic pools, compared with published results |

## Run it yourself

**The simulation** (Python 3.11, with [uv](https://docs.astral.sh/uv/)):

```bash
uv sync                                        # install once
uv run python kidney_swap/main.py              # run the full experiment and print the answer
uv run python kidney_swap/demo.py              # the 6-family example, step by step
uv run python simple_plan/checks/check_all.py  # check every file
```

**The website** (Node.js 20 or newer):

```bash
cd web
npm install
npm run dev        # open http://localhost:3000
```

## Project layout

```text
kidney_swap/     the simulation: pool, rings, greedy, exact, ilp, sweep, main
web/             the Next.js website (see web/README.md)
simple_plan/     the build plan and one check script per file
docs/            the problem statement, algorithm choice and talk script
```

The Python is written so that anyone who knows Python up to classes can read every file from top to bottom.
It uses plain loops, small classes and plain-English comments.

## Limits

This is a model built to answer one question. It is not medical advice.
All patients are simulated. Compatibility uses only blood group and one random tissue test, every test has the same pass chance *p*, and rings have at most three families.
The [Assumptions](https://donorbridge.vasumitragajbhiye.com/assumptions) page shows how much each of these choices matters.

## Team

Anirudh Gupta · Charulekha Rajesh · Sanjay Keerthan · Subhani Mahabu Mohammad · Vasumitra Gajbhiye

**3D models:** "Kidney" by lissiecowley on Sketchfab (CC BY-NC 4.0); inner structure from the NIH Human Reference Atlas, right kidney v1.3 (CC BY 4.0).

## License

The code is under the [MIT License](LICENSE). The two 3D kidney models in `web/public/models/` keep their own licenses, listed in [LICENSE-models.md](web/public/models/LICENSE-models.md).

<details>
<summary><b>For contributors</b></summary>

- [SimplePlan.md](SimplePlan.md) covers what we're building and why, and [simple_plan/INSTRUCTIONS.md](simple_plan/INSTRUCTIONS.md) covers who codes which file and how.
- Each file in `kidney_swap/` has one owner and its own check: `uv run python simple_plan/checks/check_<file>.py`.
- Branch from `main` as `simple/<role>` and open a PR once your check passes. The Lead merges.
- If the Python changes, refresh the website's numbers with `uv run python web/export_results.py` and commit `web/data/results.json`.

</details>
