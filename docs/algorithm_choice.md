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
- **We score each ring by its expected value,** `size × p^size`**, not its raw size.**
Picking by raw size gives a plan that is **worse than 2-way only** once p drops below about 0.84.

---
