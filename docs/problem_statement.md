# DonorBridge: the problem statement, in plain words

This page explains what the DonorBridge project is about, from scratch, in small steps.
It was written as a learning session, so it also records the questions that came up
along the way and how they were answered.

---

## 1. Kidney swaps

Some people need a kidney. They have a family member who wants to give them one,
but that person's kidney **does not fit** them (for example, the blood type is wrong).

We call one patient plus their donor a **family**.

Take two families:

- Family 1: Patient A and Donor A
- Family 2: Patient B and Donor B

Donor A does not fit Patient A, but **does fit Patient B**.
Donor B does not fit Patient B, but **does fit Patient A**.

So they **swap**: each donor gives to the other family's patient. Two people get kidneys.
This is a **2-way swap**.

Sometimes it takes **three** families going round in a circle
(A's donor gives to B, B's donor gives to C, C's donor gives to A).
This is a **3-way ring**, and three people get kidneys.

## 2. Tests can fail

Before a transplant, doctors run a **final test** to check that the donor and patient
really match. This test sometimes **fails** at the last minute.

We call the chance that one test passes **p**.

- p = 1 means tests always pass.
- p = 0.8 means each test passes 80% of the time.

If **any one test** in a ring fails, the **whole ring is cancelled**, because the circle is broken.

- A 2-way swap needs **2 tests** to pass.
- A 3-way ring needs **3 tests** to pass.

More tests means more chances for something to go wrong, so **3-way rings are riskier**.

## 3. The program has to choose

Picture a group of 100 families. Many swaps and rings are possible between them.

The catch: **each family can only be in one swap or ring**, because a donor has only one kidney to give.

Example with 3 families:

- Families 1 and 2 could do a 2-way swap.
- Families 1, 2 and 3 could do a 3-way ring.

You cannot do both, because Family 1 cannot give twice. So you must **pick one**:

- the swap: 2 people get kidneys, or
- the ring: 3 people get kidneys.

With 100 families there are thousands of overlapping options like this. Picking the best set
by hand is impossible, so **our program does the picking**. The set it picks is called a **plan**.

## 4. The big question

In India there is a debate about whether kidney swaps should be allowed with
**more than 2 families**. A government committee said no; a Delhi court disagreed.

So our project asks:

> **Should India allow 3-way rings?**

There is a trade-off:

- **Good side:** 3-way rings let **more people** get kidneys. Some families cannot find a
  2-way partner but fit into a ring of 3.
- **Bad side:** 3-way rings are **riskier**. They need 3 tests to pass instead of 2,
  and if one fails the whole ring is cancelled.

So "3-way rings are better" is not automatically true. It depends on **how often tests pass**, which is p.

## 5. Our experiment

**Step 1: Make pretend families.**
Real patient data is private, so the program **makes up** groups of 100 families with
realistic blood types. It makes 20 of these groups.

**Step 2: Make two plans for each group.**

- Plan A: only 2-way swaps allowed.
- Plan B: 3-way rings allowed too.

**Step 3: Score both plans.**
Work out how many people **actually** get a kidney once some tests fail (explained below).

**Step 4: Repeat for different values of p.**
Try p = 1.0, 0.9, 0.8, 0.7, 0.6 and 0.5.

Then compare: **at each p, how much better is Plan B than Plan A?**

### Step 3 in more detail: scoring a plan

Say a plan has **one 2-way swap**. If both tests pass, **2 people** get kidneys.
If either test fails, the swap is cancelled and **0 people** do.

Before the day we do not know which will happen, so we ask:
**if we did this 100 times, how many people would get a kidney on average?**

With p = 0.8, both tests pass about **64 times out of 100** (0.8 × 0.8 = 0.64).
So on average the swap gives **2 × 0.64 = 1.28 people**.

This average is the plan's **score**. The program works it out for every swap and ring in the plan
and adds them up.

### Step 4 in more detail: why try many values of p

We **do not know the real p**. It depends on how good the hospitals and labs are, and that varies.
So instead of guessing one value, we try several:

- p = 1.0: tests never fail
- p = 0.9: 1 in 10 fails
- p = 0.8: 2 in 10 fail
- ... down to p = 0.5: half fail

For each p we score both plans again. That shows **how the answer changes** as tests get less reliable.

## 6. Scoring a 3-way ring

Same idea as the swap, but a ring needs **3 tests** to pass and a success helps **3 people**.

At p = 0.8:

- Chance all 3 tests pass: 0.8 × 0.8 × 0.8 = **0.512** (about 51 times out of 100)
- Score: 3 × 0.512 = **1.54 people**

Comparing the swap and the ring:

| p   | 2-way swap score    | 3-way ring score       |
|-----|---------------------|------------------------|
| 1.0 | 2 × 1 = **2**       | 3 × 1 = **3**          |
| 0.8 | 2 × 0.64 = **1.28** | 3 × 0.512 = **1.54**   |
| 0.5 | 2 × 0.25 = **0.50** | 3 × 0.125 = **0.38**   |

When tests are reliable (p = 1.0 or 0.8), the **ring scores higher**.

When tests are unreliable (p = 0.5), the **ring scores lower than the swap**. It still helps more people
**if** it works, but it fails so often that on average it does worse.

So somewhere between 0.8 and 0.5 the ring **stops being worth it**.
Finding that turning point is what the project is really about.

## 7. Our answer

Switching to 3-way rings has costs beyond the risk: three surgeries must happen at the same time,
which is harder to organise, and India would need to change its rules. So we set a bar:

> 3-way rings are only **worth it** if they give **at least 5% more** transplants than 2-way swaps alone.

What the program found across the 20 pretend groups:

| p   | How much better 3-way is |
|-----|--------------------------|
| 1.0 | **+10.7%**               |
| 0.9 | +7.5%                    |
| 0.8 | +4.3%                    |
| 0.7 | +1.1%                    |

The extra gain **shrinks as tests get less reliable**, just like the ring score did in section 6.
It falls below the 5% bar at about **p = 0.82**.

So the project's answer is:

> **Allow 3-way rings only if tests pass more than about 82% of the time.**

Real kidney programmes have p somewhere around **0.75 to 0.90**, which is right around our cut-off.
So the honest answer is **"it depends on how good the hospitals are"**, not a simple yes or no.

---

## Questions asked during the session

**"I don't understand anything you said. Explain from scratch in small chunks."**
The first explanation jumped straight into a report item (A1, about how the solver breaks ties)
and used terms like "tie rule", "count plan" and "HiGHS" without explaining the project first.
So the explanation restarted from the very beginning: what a kidney swap is (section 1),
then why tests matter (section 2), and built up one small step at a time.

**"I did not understand step 3 and step 4."**
Step 3 (scoring) and step 4 (trying many p values) were stated too briefly.
They were re-explained with a worked example: one swap at p = 0.8, and why we test a range of p
instead of one guess, because nobody knows the real p. See "Step 3 in more detail" and
"Step 4 in more detail" in section 5.

**"I got that both tests passing is 0.64. But why multiply by 2 to get 1.28 people? How did we get people?"**
Imagine running the same swap 100 times:

- In **64** of them both tests pass. Each success gives kidneys to **2 people**, so 64 × 2 = **128 people**.
- In the other **36**, the swap is cancelled: **0 people**.

Across 100 tries, 128 people got kidneys. Per try, that is 128 ÷ 100 = **1.28 people**.

The "× 2" is there because a successful swap helps 2 people. A ring would use "× 3".

1.28 is not a real number of people (you cannot give 0.28 of a kidney). It is an **average**:
on any single day you get either 2 or 0, but over many days it works out to 1.28 per swap.
This average is called the **expected number of transplants**.

---

## Summary of the session

- Started by asking what item A1 in `reports/Making DonorBridge impressive.md` means.
  The first answer was too technical, so we restarted from scratch in small chunks.
- A side question on whether the A-tier items can be coded independently was answered
  (mostly yes, but several edit the same functions), then set aside to focus on the basics.
- Covered: kidney swaps and rings, test failures and p, why the program must choose a plan,
  the policy question for India, the experiment, how a plan is scored (expected transplants),
  why 3-way rings lose value as p falls, and the final answer (worth it only above p ≈ 0.82).
- **Next step:** the "by count" plan, which picks rings as if tests never fail.
  That is what item A1 in the report is about.
