# DonorBridge: choice of algorithm, and why

This page answers the rubric question: **what algorithm did we use, and why this over an alternative?**
It follows on from [problem_statement.md](problem_statement.md).

---

## On the slide (the short version)

- **The job:** from thousands of possible swaps and rings, pick a set where **no family is used twice**
  and the **expected number of transplants** is as big as possible.
- **We built three ways to do this:**
  **Greedy** (fast, not always the best plan), **Exact** (always the best plan, too slow on big pools) and
  **ILP** (integer linear programming: always the best plan, and fast enough for 100 families).
- **We use the ILP for every real run.** Greedy loses **10–21%** of the transplants on 100-family pools.
  Exact cannot finish a 100-family pool at all.
- **Exact is our proof that the ILP is right:** the two agree on **100 out of 100** random small pools.
- **We score each ring by its expected value, `size × p^size`, not its raw size.**
  Picking by raw size gives a plan that is **worse than 2-way only** once p drops below about 0.84.

---

## 1. The problem the algorithm has to solve

The input is a list of **rings** (2-way swaps and 3-way rings), each worth some number of transplants.
The output is a **plan**: a set of rings where no family appears twice.

This is a "pick the best set of non-clashing items" problem. With rings of up to 3 families it is
**NP-hard**: no known method is fast on every possible input (Abraham, Blum & Sandholm 2007).
With 2-way swaps only it would be an easier matching problem, but 3-way rings are the whole point of our project.
So we needed a method that is **always right** and still **fast enough on a 100-family pool**,
which has about **6,100 possible rings**.

## 2. The three solvers we built

All three have the same method, `solve(rings, p)`, so any one can be swapped for another.

| | Greedy (`greedy.py`) | Exact (`exact.py`) | ILP (`ilp.py`) |
|---|---|---|---|
| **Idea** | Sort rings by value, best first. Take each ring that does not clash with one already taken. | For each ring, try "take it" and "skip it" (recursion), keep the better. A bound skips branches that cannot win. | Describe the problem as yes/no choices plus rules, and let the HiGHS library find the best answer. |
| **Always the best plan?** | No | Yes | Yes (we check the solver reports "Optimal") |
| **Speed** | About 0.6 ms at 100 families | 2 ms at 20 families, 0.2 to 1.7 s at 25, over a minute at 40 | About 160–200 ms at 100 families |
| **Works on 100 families?** | Yes, but loses transplants | No (too slow, and too deep for Python's recursion limit) | Yes |
| **Big-O** | Sorting: about R log R for R rings | Up to 2^R in the worst case | NP-hard in general, but fast in practice on pools like ours |
| **Our use** | Teaching example: why "best first" is not enough | Proof that the ILP is correct | **Every real run** |

### Why not Greedy?

Greedy takes the most valuable ring first, but that ring can block two or three other rings that together are worth more.

The 6-family worked example shows it at p = 1.0:

- Greedy takes the 3-way ring (2, 3, 4) first, which blocks everything else: **3 transplants**.
- The best plan is the swap (1, 4) plus the ring (2, 5, 3): **5 transplants**.

On real-sized pools the loss is large, and it grows as p falls (20 pools of 100 families each, our own run):

| p | Greedy's average loss vs the best plan | Worst pool | Pools where Greedy found the best plan |
|---|---|---|---|
| 1.0 | 9.7% | 18.0% | 0 of 20 |
| 0.9 | 13.3% | 20.2% | 0 of 20 |
| 0.8 | 17.1% | 24.0% | 0 of 20 |
| 0.7 | 21.1% | 29.7% | 0 of 20 |

Our whole answer is a gap of about **5%** between two plans. A method that is off by 10–20% would hide that gap completely.

### Why not Exact?

Exact always finds the best plan, but every extra ring can double the work.
Measured on our pools (median and slowest of 5 pools):

| Families | Rings (average) | Median time | Slowest pool |
|---|---|---|---|
| 10 | 9 | under 0.1 ms | 0.1 ms |
| 15 | 27 | 0.3 ms | 1.8 ms |
| 20 | 56 | 2.1 ms | 159 ms |
| 25 | 96 | 186 ms | 1.7 s |

At 40 families one pool takes over a minute. A 100-family pool has about 6,100 rings. Exact calls itself once per ring,
which is far past Python's limit of about 1,000 nested calls, so `ExactSolver` refuses any list longer than 900 rings
and tells you to use `IlpSolver` instead.

Exact still has a job: it is **independent evidence** that the ILP is right (section 4).

### Why the ILP?

The ILP describes the problem in three parts:

1. **One yes/no choice per ring:** take it (1) or skip it (0).
2. **A score to maximise:** the total value of the rings taken.
3. **One rule per family:** at most one of the rings containing that family can be taken.

The HiGHS solver then finds the best answer. Inside, it also does "take or skip" branching, like our Exact solver,
but it adds much stronger shortcuts (it first solves an easier version where choices can be fractions, and uses that to
cut away most of the branches). That is why it finishes a 100-family pool in under a quarter of a second,
and the whole experiment (20 pools × 6 values of p, and more) runs in about 22 seconds.

It is also short: about 25 lines in `ilp.py`, written with the `pulp` library.

**Its limit:** the ILP slows down on much bigger pools (25 to 52 seconds at 200 families in our research runs).
A good library pushes the wall back; it does not remove it. For our question, 100 families is enough.

## 3. How we score a ring: expected value, not raw count

The solver maximises whatever score we give it, so the scoring rule is part of the algorithm choice too.

| Scoring rule | Ring value | What it assumes |
|---|---|---|
| **By count** | `size` (a 3-way ring = 3) | Every test passes |
| **By expected value** (what we use) | `size × p^size` | Each test passes with chance p; one failure cancels the whole ring |

Picking by count often fills the plan with risky 3-way rings, because many plans tie on count
(three 2-way swaps and two 3-way rings are both worth 6). When tests really do fail, those plans lose transplants.

Expected transplants per pool (20 pools of 100 families, from `main.py`):

| p | 2-way only | 3-way, picked by count | 3-way, picked by expected value |
|---|---|---|---|
| 1.0 | 43.5 | 48.2 (+10.7%) | 48.2 (+10.7%) |
| 0.9 | 35.2 | 36.7 (+4.1%) | 37.9 (+7.5%) |
| 0.8 | 27.8 | 27.1 (**−2.5%**) | 29.0 (+4.3%) |
| 0.7 | 21.3 | 19.4 (**−9.1%**) | 21.5 (+1.1%) |
| 0.6 | 15.7 | 13.2 (**−15.7%**) | 15.7 (0.0%) |

Picking by expected value **never does worse than 2-way only**, because it simply stops choosing 3-way rings when they
are not worth the risk (below p = 2/3, where `3 × p³` falls under `2 × p²`).
Picking by count does worse than 2-way only below about p = 0.84.

Note: how much worse "by count" looks depends on how ties are broken. `IlpSolver.solve_by_count` lets us choose the tie rule
(the UK prefers fewer 3-way rings), and at p = 0.8 the result moves between −3.5% and +4.3%.
Expected value has no such problem.

## 4. How we know the ILP gives the right answer

- `compare_solvers.py` runs Exact and the ILP on **100 random pools** of 10 families at p = 1.0 and p = 0.7.
  They agree on the plan value in **all 100**.
- In our research runs, a brute-force check of every possible subset, Exact and the ILP agreed on **1,158 small cases**
  with no disagreements.
- `ilp.py` refuses to return an answer unless HiGHS reports the status "Optimal".

## 5. The smaller choices

- **Finding rings: plain nested loops** (`rings.py`). For 3-way rings this is about n³ checks: one million at 100 families,
  which takes well under a second. A cleverer graph search would be faster but harder to read, and the solver is the slow part anyway.
- **Rings capped at 3 families.** Allowing 4-way rings added at most +1.1% at p = 1 and nothing at p ≤ 0.7,
  while the number of rings grew 6 to 21 times. It is also the limit India is actually debating.
- **Libraries we did not use.** A ready-made kidney-exchange solver (`kep_solver`) would have hidden the algorithm,
  and the course is about showing it. The default `pulp` solver (CBC) does not run on Apple-silicon Macs, so we use HiGHS.

## Sources

- Abraham, Blum & Sandholm (2007), *Clearing algorithms for barter exchange markets*: picking rings of up to 3 is NP-hard.
- Saidman et al. (2006), *Transplantation* 81(5): our realistic pools match their Table 6 (`compare_solvers.py`).
- Manlove & O'Malley (2014): the UK's rule of preferring fewer 3-way rings when plans tie.
- Timings and accuracy numbers: measured on our own code (`timing.py`, `compare_solvers.py`, `main.py`) on an Apple-silicon Mac.
  Research runs: [reports/Making DonorBridge impressive.md](../reports/Making%20DonorBridge%20impressive.md).
