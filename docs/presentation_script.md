# DonorBridge: presentation script

Target: **about 7:45**, inside the 10-minute slot, leaving time for questions.
Five speakers. Everything runs on **localhost**.

---

## 1. Outline

| # | Time | Speaker | Tab | Rubric item | One-line purpose |
|---|---|---|---|---|---|
| 1 | 0:00–1:45 | Speaker 1 | Home, Problem statement | 1 · Problem | Make everyone feel the problem, and why a computer has to choose |
| 2 | 1:45–3:15 | Speaker 2 | Assumptions, Decomposition, How it works (top) | 2 · Assumptions, 3 · Decomposition | What we simplified, and how we broke the problem down before coding |
| 3 | 3:15–4:30 | Speaker 3 | How it works (Algorithm screens) | 4 · Algorithm | Which method picks the plan, and why it beats the alternatives |
| 4 | 4:30–6:00 | Speaker 4 | How it works (Demo screen), Demo, Lab | 5 · Demo | Two normal cases and one edge case, run live |
| 5 | 6:00–7:15 | Speaker 5 | Answer, Sweep, Realistic | (the result) | The verdict, the numbers behind it, and why we trust them |
| 6 | 7:15–7:45 | Speaker 3 | AI usage, Credits | 6 · AI usage | How we used AI, then close |

**Why this order:** the problem comes first. Assumptions turn it into something we can solve.
The decomposition and the algorithm show how we built it. The demo proves it works on small cases.
The answer is the same program run at scale. AI usage and credits close the talk.

---

## 2. Before the talk (do this 10 minutes early)

- [ ] `cd web && npm run build && npm run start` (not `npm run dev`: dev mode builds each page the first time you open it, so pages load slowly)
- [ ] Open these **12 tabs, in this order**, on `http://localhost:3000`:
  1. `/` (Home)
  2. `/problem-statement`
  3. `/assumptions`
  4. `/decomposition`
  5. `/how-it-works`
  6. `/demo`
  7. `/lab`
  8. `/answer`
  9. `/sweep`
  10. `/realistic`
  11. `/ai-usage`
  12. `/credits`
- [ ] Reload tab 1 just before starting, so the intro plays fresh.
- [ ] Set Lab (tab 7) to **20 families, seed 19, p = 1.00** and check the numbers match the ones in Speaker 4's part.
- [ ] Demo (tab 6): p set to **1.0**. Problem statement (tab 2): scrolled to the top.
- [ ] Optional: a terminal in the project folder with `uv run python kidney_swap/demo.py` typed, ready to press Enter.
- [ ] Notifications off, browser zoom so text is readable from the back, mouse plugged in.
- [ ] **Do not press Escape.** It jumps to the home page.

---

## 3. Script

How to read this: **Do** = what the person at the laptop does. **Say** = what the speaker says.
The words are a guide. Say them in your own way, but keep to the time.

---

### Speaker 1: The problem (0:00–1:45)

**Do:** Tab 1 (Home). Let the "DonorBridge" intro play.

**Say:**
> Hi, we're [team name]. Our project is DonorBridge, and our question is simple:
> should India allow 3-way kidney swaps?

**Do:** Tab 2 (Problem statement). First screen: *"A willing donor whose kidney does not fit."*

**Say:**
> Every year about 2.2 lakh people in India reach kidney failure. Most transplants here come from a
> family member. But often that person's kidney doesn't fit: the blood group is wrong, or the body
> would reject it. So the family has a willing donor, and still no transplant.

**Do:** Scroll to *"Families swap donors."*

**Say:**
> The fix is a swap. If my donor fits your patient, and your donor fits mine, we trade, and two people
> get kidneys. Sometimes no pair works, but three families fit in a circle. That's a 3-way ring.
> Today swaps are only about 2% of India's living transplants, against 16% in the US.

**Do:** Scroll to *"Blood groups decide who can give to whom."* Click donor **O**, then **A**.

**Say:**
> Blood groups make this hard. An O donor can give to anyone, but an O patient can only take from O.
> So in our groups of 100 families, about 50 patients need an O kidney, and only about 8 donors are O.

**Do:** Scroll to *"One failed test cancels the whole ring."* Click p = **0.8**, then **0.6**.

**Say:**
> Here's the catch. Just before surgery there's a final test, and it can fail. We call the chance it
> passes "p". A swap needs 2 tests to pass. A ring needs 3, and if any one fails, nobody in the ring
> gets a kidney. At 0.8 the ring still helps more people on average. At 0.6 the swap wins.

**Do:** Scroll to *"Each family can only be in one ring."*

**Say:**
> And a donor has one kidney, so each family can be in only one swap or ring. In 100 families there
> are thousands of overlapping options. That's over 4,000 possible rings. Nobody can pick the best set
> by hand. That's why we need an algorithm.

**Do:** Scroll to *"India is still deciding."*, then to *"Our problem statement."*

**Say:**
> This is a live question. This May the Delhi High Court said swaps of more than two families are
> allowed, but the law itself hasn't changed. So our question is: at what test pass rate p do
> 3-way rings stop being worth it? "Worth it" means at least 5% more transplants.
> [Speaker 2] will show what we simplified to answer it.

---

### Speaker 2: Assumptions and decomposition (1:45–3:15)

**Do:** Tab 3 (Assumptions). Top section *"A simple, made-up pool."*

**Say:**
> Real patient data is private, so we generate our own: 20 groups of 100 families, using India's
> blood-group mix. Only blood group and one tissue test decide whether a donor fits. Every final test
> passes with the same chance p, and rings have at most 3 families.

**Do:** Scroll to *"02 · The rules the solver must obey."*

**Say:**
> The program follows three rules. Each ring is a yes or no. Each family is in at most one chosen ring.
> And it maximises *expected* transplants: a ring of k families is worth k times p to the power k.

**Do:** Scroll to *"04 · What if we drop one?"* Tap the card **"Rings of 3 families at most"**.

**Say:**
> We also checked what each simplification costs us. For example, allowing 4-way rings adds at most
> 1.1%, so stopping at 3 loses almost nothing.

**Do:** Tab 4 (Decomposition). Click one flowchart (for example **Find rings** or **Greedy**) and step through 3 or 4 boxes.

**Say:**
> Before writing any code, we broke the problem into steps and drew a flowchart for each one.
> Here's one: [read the boxes as you step through].

**Do:** Tab 5 (How it works). Scroll to *"Five steps. One file each."*, then to *"Answers before code."*

**Say:**
> Five steps: make families, find rings, score them, pick a plan, and repeat for every p.
> Each step became one Python file with one owner. And we solved a 6-family example by hand first,
> so every test knew the right answer before the code existed.
> [Speaker 3] will explain how we pick the plan.

---

### Speaker 3: The algorithm (3:15–4:30)

**Do:** Same tab (How it works). Scroll to *"Four ways to pick a plan."*

**Say:**
> We looked at four ways to pick the plan. Brute force tries every combination. For 100 families
> that's 2 to the power 4,405 tries, which is impossible. Greedy sorts rings best first and grabs
> them. It's fast, but it can miss a better plan, and you'll see that in the demo.

**Do:** Scroll to *"Take it, or skip it."*

**Say:**
> Exact tries both choices for every ring, take it or skip it, and keeps the better one.
> It always finds the best plan.

**Do:** Scroll to *"Big-O meets reality."*

**Say:**
> But that tree doubles with every ring. By 25 families, Exact can't finish within our 10-second
> limit. So we use an ILP. We write the rules as yes-or-no variables, and a solver library, HiGHS, finds
> the proven best plan. 100 families take under a second.
> Over Greedy, we gain correctness. Over Exact, we gain speed.

**Do:** Scroll to *"Two checks agree."*

**Say:**
> We don't trust it blindly. On small pools, Exact and the ILP always agree. And a thousand simulated
> nights before surgery match our formula. [Speaker 4] will run it live.

**Do:** Leave the tab where it is. Speaker 4 picks up here.

---

### Speaker 4: Demo (4:30–6:00)

**Do:** Same tab. Scroll to *"Two normal cases. One edge case."* Pause about 5 seconds.

**Say:**
> Two normal cases and one edge case. Let's run them.

**Do:** Tab 6 (Demo). p = **1.0**. Point at the Greedy and Exact boxes.

**Say:**
> Normal case 1: six families. Greedy grabs the ring that looks best and gets 3 transplants.
> Exact finds a combination that gives 5. Same families, two more people helped.

**Do:** Switch p to **0.6**.

**Say:**
> Now let tests fail more often. At p = 0.6 the best plan drops the 3-way ring and uses safer swaps.
> The program adapts its plan to the risk.

**Do (optional, 10 seconds):** Switch to the terminal and press Enter on `uv run python kidney_swap/demo.py`.

**Say (optional):**
> Same answer from our Python code: Greedy 3, Exact 5.

**Do:** Tab 7 (Lab). Families **20**, seed **19**, p at **1.00**. Point at "2-way only" and "3-way · by expected".

**Say:**
> Normal case 2: a random group of 20 families. With every test passing, swaps alone help 8 people,
> and allowing rings helps 11.

**Do:** Drag p slowly down to about **0.70**.

**Say:**
> As tests fail more, that gap almost disappears: about 3.9 against 4.1.

**Do:** Drag Families down to **4**, seed **0**.

**Say:**
> Edge case: four families where no donor fits anyone else's patient. Zero rings. The program returns
> an empty plan and zero transplants, without crashing.

**Say:**
> So rings help less as tests fail. Where exactly is the line? Over to [Speaker 5].

---

### Speaker 5: The answer (6:00–7:15)

**Do:** Tab 8 (Answer). First screen. Drag p **above** 0.82, then **below** it.

**Say:**
> Our answer: allow 3-way rings only if the final test passes more than about 82% of the time.
> Above that, rings are worth it. Below it, they aren't.

**Do:** Scroll to *"Rings must earn 5% more."*

**Say:**
> Why a 5% bar? Three surgeries at the same time are harder to organise, and need new rules.
> A tiny gain isn't worth that.

**Do:** Scroll to *"The gain shrinks as tests fail."*, then *"They sit right on the line."*

**Say:**
> When every test passes, rings add about 11%. At 0.8, only about 4%. And real hospitals pass 75 to 90%
> of tests, so they sit right on our line. It depends on how good the hospital is.

**Do:** Tab 9 (Sweep). Click the p chips 1.0, 0.8 and 0.6.

**Say:**
> These numbers come from running our program on 20 groups of 100 families, at six values of p.

**Do:** Tab 10 (Realistic). Point at the "Ours vs the paper" table, then the two cut-off numbers.

**Say:**
> To check our pools are believable, we compared them with a published study, Saidman et al. 2006.
> We're within 2.8% of their numbers. And with harder-to-match patients, like real hospitals have, rings stay worth
> it down to about 0.74. [Speaker 3] will tell you how we used AI.

---

### Speaker 3: AI usage and close (7:15–7:45)

**Do:** Tab 11 (AI usage).

**Say:**
> We used Claude as a helper. It helped us brainstorm and talk through the plan. Choosing the
> algorithm and the model was our decision. We wrote the functions ourselves, with Claude helping on
> logic now and then. Claude wrote the unit tests for our functions, and most of this website's code,
> following our designs.

**Do:** Tab 12 (Credits).

**Say:**
> So, should India allow 3-way swaps? Yes, in hospitals whose final tests pass more than about 82% of
> the time. Thank you. We're happy to take questions.

---

## 4. If something goes wrong

- **A page is blank or frozen:** reload that tab (Cmd+R). The intro plays once; click it to skip.
- **Lab numbers look different from the script:** say the numbers on screen. The point is "the gap
  shrinks as p drops", not the exact values.
- **Running long:** cut the Sweep tab (the Answer page already shows the bars) and the optional terminal step.
- **Likely questions:**
  - *Why not 4-way rings?* They add at most 1.1% (the Assumptions card).
  - *Why 5%?* It's our choice, not a medical rule. With a 3% or 10% bar the cut-off moves (the Assumptions card "Rings must add 5%").
  - *Is the data real?* No, real data is private. We generate it, and it matches a published study within about 3%.
