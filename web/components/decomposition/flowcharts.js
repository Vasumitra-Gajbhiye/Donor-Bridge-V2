// flowcharts.js: the flowcharts on the Decomposition page, written out as plain data.
//
// Each flowchart follows one step of our plan (SimplePlan.md) and one file in kidney_swap/.
// A flowchart has:
//
//   nodes   the boxes. x and y are the CENTRE of the box, in drawing units.
//           kind is one of: start, end, step, decision, loop, data
//           text is the main words (a "\n" starts a new line), code is a small line of code under them.
//           lines are the pseudocode line numbers that this box stands for.
//   edges   the arrows. exit and enter say which side of the box the arrow leaves and joins
//           (top, bottom, left, right). via is a list of corner points for arrows that loop back.
//   code    the pseudocode, one string per line.
//   steps   the walk-through. Each step lights up one box, says what happens there,
//           and can show an example (a few chips and rows of real data).
//
// The examples use the 6-family pool from kidney_swap/demo.py, so every chart tells the same story.
// The Sweep chart reads its numbers from data/results.json, so it matches the Sweep page.

import RESULTS from "@/lib/results";

// The two columns most charts use: the main line of boxes, and the boxes off to the side.
const MAIN = 270;
const SIDE = 570;
// The empty lanes left and right of the boxes, where the arrows that loop back run.
const LEFT_LANE = 60;
const RIGHT_LANE = 705;

// ---------------------------------------------------------------
// Small helpers so the examples below stay short.
// ---------------------------------------------------------------

// Turns a list of texts into chips that all have the same look ("", "on", "red" or "dim").
function chipsOf(texts, state) {
  const chips = [];
  for (const text of texts) {
    chips.push({ text: text, state: state });
  }
  return chips;
}

// ---------------------------------------------------------------
// The 6-family example pool (kidney_swap/demo.py, build_example_pool).
// ---------------------------------------------------------------

const DEMO_FAMILY_ROWS = [
  { label: "Family 1", value: "patient A · donor B" },
  { label: "Family 2", value: "patient O · donor B" },
  { label: "Family 3", value: "patient B · donor O" },
  { label: "Family 4", value: "patient B · donor O" },
  { label: "Family 5", value: "patient B · donor B" },
  { label: "Family 6", value: "patient B · donor AB" }
];

const DEMO_ARROWS = [
  "1→4", "1→6", "2→3", "2→4", "2→5", "2→6", "3→1", "3→2", "3→4",
  "3→5", "3→6", "4→1", "4→2", "4→6", "5→3", "5→4", "5→6"
];

const SWAPS = ["(1, 4)", "(2, 3)", "(2, 4)", "(3, 5)"];
const THREE_RINGS = ["(2, 3, 4)", "(2, 5, 3)", "(2, 5, 4)"];
const ALL_RINGS = SWAPS.concat(THREE_RINGS);

// ---------------------------------------------------------------
// The sweep numbers (data/results.json), worked out once here.
// ---------------------------------------------------------------

const SWEEP_ROWS = RESULTS.sweep.rows;
const THRESHOLD = Number(RESULTS.sweep.threshold);
const POOL_COUNT = RESULTS.sweep.pools;
const FAMILY_COUNT = RESULTS.sweep.families;

let crossoverText = "none";
if (RESULTS.sweep.crossover !== null) {
  crossoverText = Number(RESULTS.sweep.crossover).toFixed(2);
}

// The first p (going down from 1.0) where the gain is under the threshold, or -1 if there is none.
let firstUnderIndex = -1;
for (let index = 0; index < SWEEP_ROWS.length; index++) {
  if (firstUnderIndex === -1 && Number(SWEEP_ROWS[index].gain_by_expected) < THRESHOLD) {
    firstUnderIndex = index;
  }
}

// One row per p: the p, then the gain of 3-way over 2-way only. Gains under the bar are red.
const GAIN_ROWS = [];
for (const row of SWEEP_ROWS) {
  const gain = Number(row.gain_by_expected);
  GAIN_ROWS.push({
    label: "p = " + Number(row.p).toFixed(1),
    value: Number(row.two_way).toFixed(1) + " → " + Number(row.three_by_expected).toFixed(1) + "   +" + gain.toFixed(1) + "%",
    state: gain < THRESHOLD ? "red" : ""
  });
}

// What the last steps of the Sweep chart say, worked out from the real rows.
let firstUnderSay = "The gain never drops under " + THRESHOLD + "%, so there is no p*.";
let lineSay = "With no p under the bar, there is no line to draw.";
let lineRows = [];
if (firstUnderIndex > 0) {
  const before = SWEEP_ROWS[firstUnderIndex - 1];
  const after = SWEEP_ROWS[firstUnderIndex];
  const pBefore = Number(before.p).toFixed(1);
  const pAfter = Number(after.p).toFixed(1);
  const gainBefore = Number(before.gain_by_expected).toFixed(2);
  const gainAfter = Number(after.gain_by_expected).toFixed(2);
  firstUnderSay = "At p = " + pBefore + " the gain is " + gainBefore + "%. At p = " + pAfter + " it is " + gainAfter +
    "%, the first one under " + THRESHOLD + "%.";
  lineSay = "The real crossing is somewhere between " + pAfter + " and " + pBefore +
    ". We draw a straight line between the two points and find where it hits " + THRESHOLD + "%.";
  lineRows = [
    { label: "point before", value: "(" + pBefore + ", " + gainBefore + "%)" },
    { label: "point after", value: "(" + pAfter + ", " + gainAfter + "%)" },
    { label: "p*", value: pAfter + " + " + (Number(pBefore) - Number(pAfter)).toFixed(1) + " × (" + THRESHOLD + " − " + gainAfter + ") ÷ (" + gainBefore + " − " + gainAfter + ")" },
    { label: "p*", value: "≈ " + crossoverText, state: "red" }
  ];
} else if (firstUnderIndex === 0) {
  firstUnderSay = "Even at p = 1.0 the gain is under " + THRESHOLD + "%.";
  lineSay = "There is no earlier p to draw a line from, so p* is simply 1.0.";
}

// =====================================================================================
// 0. The whole program (main.py)
// =====================================================================================

const WHOLE = {
  id: "whole",
  number: "0",
  title: "The whole program",
  file: "kidney_swap/main.py",
  summary: "One command: make the pools, find the rings, pick the best ones at each p, and print p*.",
  width: 720,
  height: 910,
  nodes: [
    { id: "start", kind: "start", x: MAIN, y: 40, text: "Start", code: "main(100, 20)", lines: [1] },
    { id: "pools", kind: "step", x: MAIN, y: 140, text: "Make 20 pools", code: "make_pool(100, seed)", lines: [2, 3, 4], link: "make-pool" },
    { id: "rings", kind: "step", x: MAIN, y: 240, text: "Find every swap and ring", code: "find_rings(pool, 3)", lines: [5], link: "find-rings" },
    { id: "solve", kind: "step", x: MAIN, y: 340, text: "Pick the best rings", code: "IlpSolver().solve(rings, p)", lines: [5], link: "ilp" },
    { id: "rows", kind: "step", x: MAIN, y: 440, text: "Average each policy at each p", code: "run_sweep(…) → rows", lines: [5, 6], link: "sweep" },
    { id: "check", kind: "decision", x: MAIN, y: 555, text: "Gain under 5%\nat some p?", lines: [7, 8] },
    { id: "pstar", kind: "step", x: MAIN, y: 670, text: "Work out p*", code: "find_crossover(rows)", lines: [7, 10, 11], link: "sweep" },
    { id: "never", kind: "step", x: SIDE, y: 555, w: 220, text: "No p*: 3-way is\nworth it at every p", lines: [8, 9] },
    { id: "print", kind: "data", x: MAIN, y: 775, text: "Print the answer", code: "save results/sweep.png", lines: [6, 12] },
    { id: "end", kind: "end", x: MAIN, y: 870, text: "End" }
  ],
  edges: [
    { from: "start", to: "pools" },
    { from: "pools", to: "rings" },
    { from: "rings", to: "solve" },
    { from: "solve", to: "rows" },
    { from: "rows", to: "check" },
    { from: "check", to: "pstar", label: "yes" },
    { from: "check", to: "never", label: "no", exit: "right", enter: "left" },
    { from: "pstar", to: "print" },
    { from: "never", to: "print", exit: "bottom", enter: "right" },
    { from: "print", to: "end" }
  ],
  code: [
    "main(n_families = 100, n_pools = 20):",
    "    pools ← empty list",
    "    for seed in 0, 1, … 19:",
    "        add make_pool(100, seed) to pools        # charts 1 and 2",
    "    rows ← run_sweep(pools, p values, ILP)      # charts 3, 4c and 5",
    "    print the table of rows",
    "    p* ← find_crossover(rows)                   # chart 5",
    "    if p* is none:",
    "        print \"3-way rings are worth it at every p\"",
    "    else:",
    "        print \"3-way rings are worth it while p > p*\"",
    "    save the chart to results/sweep.png"
  ],
  steps: [
    {
      node: "start",
      say: "One command runs the whole experiment. It answers one question: below which p do 3-way rings stop being worth it?",
      example: {
        label: "The settings",
        rows: [
          { label: "families per pool", value: String(FAMILY_COUNT) },
          { label: "pools", value: String(POOL_COUNT) },
          { label: "p values", value: "1.0, 0.9, 0.8, 0.7, 0.6, 0.5" },
          { label: "worth it means", value: "at least " + THRESHOLD + "% more transplants" }
        ]
      }
    },
    {
      node: "pools",
      say: "Make 20 random pools of 100 families. The seeds are 0 to 19, so every run makes exactly the same pools.",
      example: {
        label: "What comes out",
        rows: [
          { label: "a family", value: "patient blood + donor blood" },
          { label: "an arrow i → j", value: "donor i can give to patient j" },
          { label: "a pool", value: "families + arrows" }
        ],
        note: "Click this box to open chart 1."
      }
    },
    {
      node: "rings",
      say: "In each pool, list every 2-way swap and every 3-way ring. Rings do not depend on p, so we find them once per pool.",
      example: { label: "In the 6-family demo pool", chips: chipsOf(ALL_RINGS, "") }
    },
    {
      node: "solve",
      say: "For each p, the ILP picks the rings that give the most expected transplants, with no family used twice.",
      example: {
        label: "A ring of k families is worth",
        rows: [
          { label: "2-way swap", value: "2 × p²" },
          { label: "3-way ring", value: "3 × p³" }
        ],
        note: "A ring only goes ahead if all k final tests pass, which happens with chance pᵏ."
      }
    },
    {
      node: "rows",
      say: "Average over the 20 pools: 2-way only, against 3-way rings picked by expected value. That gives one row per p.",
      example: { label: "Rows · 2-way → 3-way, gain", rows: GAIN_ROWS }
    },
    {
      node: "check",
      say: "Does the 3-way gain ever fall under our " + THRESHOLD + "% bar? Red rows are under it, so the answer is yes.",
      example: { label: "Gain at each p", rows: GAIN_ROWS }
    },
    {
      node: "pstar",
      say: "Find the p where the gain crosses " + THRESHOLD + "%. That p is our answer, p*.",
      example: { label: "The answer", rows: [{ label: "p*", value: "≈ " + crossoverText, state: "red" }] }
    },
    {
      node: "print",
      say: "Print the table and the answer, and save the chart to results/sweep.png.",
      example: {
        label: "Printed",
        rows: [{ label: "ANSWER", value: "3-way worth it while p > " + crossoverText, state: "red" }]
      }
    },
    {
      node: "end",
      say: "Done. Each box above has its own chart. Click a box with ↗ to open it."
    }
  ]
};

// =====================================================================================
// 1. Make a pool (pool.py, make_pool: the families)
// =====================================================================================

const MAKE_POOL = {
  id: "make-pool",
  number: "1",
  title: "Make a pool",
  file: "kidney_swap/pool.py",
  summary: "Draw random families until we have n who need a swap. A family that can donate to itself goes home.",
  width: 720,
  height: 690,
  nodes: [
    { id: "start", kind: "start", x: MAIN, y: 40, text: "Start", code: "make_pool(n, seed)", lines: [1, 2] },
    { id: "loop", kind: "decision", x: MAIN, y: 155, text: "Fewer than n\nfamilies?", lines: [3] },
    { id: "draw", kind: "step", x: MAIN, y: 270, text: "Draw patient and donor", code: "blood groups, India mix", lines: [4, 5] },
    { id: "blood", kind: "decision", x: MAIN, y: 385, text: "Donor's blood fits\nown patient?", lines: [6] },
    { id: "tissue", kind: "decision", x: MAIN, y: 515, text: "Own tissue test\nfails? (11%)", lines: [8] },
    { id: "home", kind: "step", x: MAIN, y: 630, text: "Family goes home", code: "own donor can give", lines: [10] },
    { id: "join", kind: "step", x: SIDE, y: 385, w: 220, text: "Family joins", code: "families.add(…)", lines: [7, 9] },
    { id: "done", kind: "end", x: SIDE, y: 155, text: "Return families", code: "→ draw arrows", lines: [11] }
  ],
  edges: [
    { from: "start", to: "loop" },
    { from: "loop", to: "draw", label: "yes" },
    { from: "loop", to: "done", label: "no", exit: "right", enter: "left" },
    { from: "draw", to: "blood" },
    { from: "blood", to: "join", label: "no", exit: "right", enter: "left" },
    { from: "blood", to: "tissue", label: "yes" },
    { from: "tissue", to: "join", label: "yes", exit: "right", enter: "bottom" },
    { from: "tissue", to: "home", label: "no" },
    { from: "home", to: "loop", exit: "left", enter: "top", via: [[LEFT_LANE, 630], [LEFT_LANE, 95], [MAIN, 95]] },
    { from: "join", to: "loop", exit: "right", enter: "top", via: [[RIGHT_LANE, 385], [RIGHT_LANE, 95], [MAIN, 95]] }
  ],
  code: [
    "make_pool(n, seed):",
    "    families ← empty list",
    "    while there are fewer than n families:",
    "        patient ← random blood group (India mix)",
    "        donor ← random blood group (India mix)",
    "        if donor can NOT give to patient:",
    "            add Family(patient, donor)",
    "        else if their own tissue test fails (11%):",
    "            add Family(patient, donor)",
    "        # otherwise their own donor can give: they go home",
    "    # next: draw the arrows (chart 2)"
  ],
  steps: [
    {
      node: "start",
      say: "We want n families who need a swap. Here n = 6, to build the demo pool.",
      example: { label: "Families so far", rows: [{ label: "n", value: "6" }, { label: "families", value: "0" }] }
    },
    { node: "loop", say: "0 of 6 so far, so keep drawing.", example: { label: "Families so far", rows: [{ label: "families", value: "0 of 6" }] } },
    {
      node: "draw",
      say: "Draw a patient and a donor. Blood groups follow India's mix: O 37%, B 32%, A 23%, AB 8%.",
      example: { label: "This draw", chips: [{ text: "patient A", state: "on" }, { text: "donor B", state: "on" }] }
    },
    {
      node: "blood",
      say: "Can a B donor give to an A patient? No. This family cannot donate to itself.",
      example: { label: "This draw", chips: [{ text: "patient A", state: "on" }, { text: "donor B", state: "red" }], note: "B gives only to B and AB." }
    },
    {
      node: "join",
      say: "So they need a swap: family 1 joins the pool.",
      example: { label: "Families so far", rows: [DEMO_FAMILY_ROWS[0]] }
    },
    { node: "loop", say: "1 of 6. Keep drawing.", example: { label: "Families so far", rows: [DEMO_FAMILY_ROWS[0]] } },
    {
      node: "draw",
      say: "Next draw: patient A, donor O.",
      example: { label: "This draw", chips: [{ text: "patient A", state: "on" }, { text: "donor O", state: "on" }] }
    },
    {
      node: "blood",
      say: "O gives to everyone, so the blood fits.",
      example: { label: "This draw", chips: [{ text: "patient A", state: "on" }, { text: "donor O", state: "on" }], note: "O can give to O, A, B and AB." }
    },
    {
      node: "tissue",
      say: "Their own tissue test passes (that happens 89% of the time).",
      example: { label: "Tissue test", rows: [{ label: "fails 11%", value: "passed" }] }
    },
    {
      node: "home",
      say: "Their own donor can give, so they do not need a swap. They are not added.",
      example: { label: "Families so far", rows: [DEMO_FAMILY_ROWS[0]], note: "This is why every family in a pool needs help." }
    },
    {
      node: "loop",
      say: "Still under 6. (The next draw, patient O with donor B, joins the same way as family 1.)",
      example: { label: "Families so far", rows: [DEMO_FAMILY_ROWS[0], DEMO_FAMILY_ROWS[1]] }
    },
    {
      node: "draw",
      say: "Next draw: patient B, donor O.",
      example: { label: "This draw", chips: [{ text: "patient B", state: "on" }, { text: "donor O", state: "on" }] }
    },
    { node: "blood", say: "O gives to B, so the blood fits.", example: { label: "This draw", chips: [{ text: "patient B", state: "on" }, { text: "donor O", state: "on" }] } },
    {
      node: "tissue",
      say: "But their own tissue test fails (an 11% chance). The kidney would be rejected.",
      example: { label: "Tissue test", rows: [{ label: "fails 11%", value: "failed", state: "red" }] }
    },
    {
      node: "join",
      say: "So they need a swap too: family 3 joins.",
      example: { label: "Families so far", rows: DEMO_FAMILY_ROWS.slice(0, 3) }
    },
    {
      node: "loop",
      say: "We keep drawing in the same way until there are 6 families.",
      example: { label: "Families so far", rows: DEMO_FAMILY_ROWS }
    },
    {
      node: "done",
      say: "6 of 6: stop. These families go on to chart 2, where we draw the arrows between them.",
      example: { label: "The pool's families", rows: DEMO_FAMILY_ROWS }
    }
  ]
};

// =====================================================================================
// 2. Draw the arrows (pool.py, make_pool: the arrows)
// =====================================================================================

const ARROWS = {
  id: "arrows",
  number: "2",
  title: "Draw the arrows",
  file: "kidney_swap/pool.py",
  summary: "Check every pair of families. An arrow i → j means donor i can give to patient j.",
  width: 720,
  height: 700,
  nodes: [
    { id: "start", kind: "start", x: MAIN, y: 40, text: "Start", code: "families from chart 1", lines: [1] },
    { id: "loop", kind: "loop", x: MAIN, y: 155, text: "Next pair (i, j)", code: "every i, every j", lines: [2, 3] },
    { id: "same", kind: "decision", x: MAIN, y: 275, text: "Same family?\ni = j", lines: [4] },
    { id: "blood", kind: "decision", x: MAIN, y: 400, text: "Donor i's blood\nfits patient j?", lines: [5] },
    { id: "tissue", kind: "decision", x: MAIN, y: 525, text: "Tissue test\npasses? (89%)", lines: [6] },
    { id: "add", kind: "step", x: MAIN, y: 640, text: "Add arrow i → j", code: "arrows.add((i, j))", lines: [7] },
    { id: "done", kind: "end", x: SIDE, y: 155, text: "Return the pool", code: "families + arrows", lines: [8] }
  ],
  edges: [
    { from: "start", to: "loop" },
    { from: "loop", to: "same", label: "next" },
    { from: "loop", to: "done", label: "all done", exit: "right", enter: "left" },
    { from: "same", to: "loop", label: "yes", exit: "left", enter: "top", via: [[LEFT_LANE, 275], [LEFT_LANE, 100], [MAIN, 100]] },
    { from: "same", to: "blood", label: "no" },
    { from: "blood", to: "loop", label: "no", exit: "left", enter: "top", via: [[LEFT_LANE, 400], [LEFT_LANE, 100], [MAIN, 100]] },
    { from: "blood", to: "tissue", label: "yes" },
    { from: "tissue", to: "loop", label: "no", exit: "left", enter: "top", via: [[LEFT_LANE, 525], [LEFT_LANE, 100], [MAIN, 100]] },
    { from: "tissue", to: "add", label: "yes" },
    { from: "add", to: "loop", exit: "left", enter: "top", via: [[LEFT_LANE, 640], [LEFT_LANE, 100], [MAIN, 100]] }
  ],
  code: [
    "arrows ← empty set",
    "for each family i:",
    "    for each family j:",
    "        if i is j: skip this pair",
    "        if donor i's blood can give to patient j:",
    "            if a random tissue test passes (89%):",
    "                add the arrow i → j",
    "return Pool(families, arrows)"
  ],
  steps: [
    {
      node: "start",
      say: "Now we link the families. We look at every ordered pair: 6 × 6 = 36 pairs.",
      example: { label: "The families", rows: DEMO_FAMILY_ROWS }
    },
    { node: "loop", say: "First pair: (1, 1).", example: { label: "This pair", chips: [{ text: "i = 1", state: "on" }, { text: "j = 1", state: "on" }] } },
    { node: "same", say: "A family cannot swap with itself. Skip it.", example: { label: "This pair", chips: [{ text: "i = 1", state: "red" }, { text: "j = 1", state: "red" }] } },
    { node: "loop", say: "Next pair: (1, 2).", example: { label: "This pair", chips: [{ text: "donor 1 is B", state: "on" }, { text: "patient 2 is O", state: "on" }] } },
    { node: "same", say: "Different families, so check the blood.", example: { label: "This pair", chips: [{ text: "donor 1 is B", state: "on" }, { text: "patient 2 is O", state: "on" }] } },
    {
      node: "blood",
      say: "An O patient can only take an O kidney. No arrow from 1 to 2.",
      example: { label: "This pair", chips: [{ text: "donor 1 is B", state: "red" }, { text: "patient 2 is O", state: "on" }] }
    },
    { node: "loop", say: "Next pair: (1, 3).", example: { label: "This pair", chips: [{ text: "donor 1 is B", state: "on" }, { text: "patient 3 is B", state: "on" }] } },
    { node: "same", say: "Different families.", example: { label: "This pair", chips: [{ text: "donor 1 is B", state: "on" }, { text: "patient 3 is B", state: "on" }] } },
    { node: "blood", say: "B gives to B, so the blood fits.", example: { label: "This pair", chips: [{ text: "donor 1 is B", state: "on" }, { text: "patient 3 is B", state: "on" }] } },
    {
      node: "tissue",
      say: "But this tissue test fails (an 11% chance). Still no arrow from 1 to 3.",
      example: { label: "Tissue test", rows: [{ label: "1 → 3", value: "failed", state: "red" }] }
    },
    { node: "loop", say: "Next pair: (1, 4).", example: { label: "This pair", chips: [{ text: "donor 1 is B", state: "on" }, { text: "patient 4 is B", state: "on" }] } },
    { node: "same", say: "Different families.", example: { label: "This pair", chips: [{ text: "donor 1 is B", state: "on" }, { text: "patient 4 is B", state: "on" }] } },
    { node: "blood", say: "B gives to B. The blood fits.", example: { label: "This pair", chips: [{ text: "donor 1 is B", state: "on" }, { text: "patient 4 is B", state: "on" }] } },
    { node: "tissue", say: "The tissue test passes (89% chance).", example: { label: "Tissue test", rows: [{ label: "1 → 4", value: "passed" }] } },
    { node: "add", say: "So we add the arrow 1 → 4.", example: { label: "Arrows so far", chips: [{ text: "1→4", state: "red" }] } },
    {
      node: "loop",
      say: "We do the same for all 36 pairs.",
      example: { label: "Arrows", chips: chipsOf(DEMO_ARROWS, "on") }
    },
    {
      node: "done",
      say: "The pool is ready: 6 families and 17 arrows. Chart 3 looks for rings in these arrows.",
      example: { label: "17 arrows", chips: chipsOf(DEMO_ARROWS, "on") }
    }
  ]
};

// =====================================================================================
// 3. Find the rings (rings.py, find_rings)
// =====================================================================================

const FIND_RINGS = {
  id: "find-rings",
  number: "3",
  title: "Find the rings",
  file: "kidney_swap/rings.py",
  summary: "Plain nested loops: every 2-way swap, then every 3-way ring that closes back on itself.",
  width: 720,
  height: 700,
  nodes: [
    { id: "start", kind: "start", x: MAIN, y: 40, text: "Start", code: "find_rings(pool, 3)", lines: [1, 2] },
    { id: "pairs", kind: "loop", x: MAIN, y: 150, text: "For each pair a < b", code: "2-way swaps", lines: [4] },
    { id: "swap", kind: "decision", x: SIDE, y: 150, w: 220, text: "a → b and\nb → a?", lines: [5] },
    { id: "addSwap", kind: "step", x: SIDE, y: 275, w: 220, text: "Add swap (a, b)", code: "rings.add((a, b))", lines: [6] },
    { id: "triples", kind: "loop", x: MAIN, y: 400, text: "For each a → b, then c", code: "3-way rings", lines: [8, 9] },
    { id: "ring", kind: "decision", x: SIDE, y: 400, w: 220, text: "b → c and\nc → a?", lines: [10] },
    { id: "addRing", kind: "step", x: SIDE, y: 525, w: 220, text: "Add ring (a, b, c)", code: "rings.add((a, b, c))", lines: [11] },
    { id: "done", kind: "end", x: MAIN, y: 640, text: "Return rings", code: "swaps, then rings", lines: [12] }
  ],
  edges: [
    { from: "start", to: "pairs" },
    { from: "pairs", to: "swap", label: "next", exit: "right", enter: "left" },
    { from: "swap", to: "addSwap", label: "yes" },
    { from: "swap", to: "pairs", label: "no", exit: "top", enter: "top", via: [[SIDE, 88], [MAIN, 88]] },
    { from: "addSwap", to: "pairs", exit: "right", enter: "top", via: [[RIGHT_LANE, 275], [RIGHT_LANE, 88], [MAIN, 88]] },
    { from: "pairs", to: "triples", label: "all done" },
    { from: "triples", to: "ring", label: "next", exit: "right", enter: "left" },
    { from: "ring", to: "addRing", label: "yes" },
    { from: "ring", to: "triples", label: "no", exit: "top", enter: "top", via: [[SIDE, 338], [MAIN, 338]] },
    { from: "addRing", to: "triples", exit: "right", enter: "top", via: [[RIGHT_LANE, 525], [RIGHT_LANE, 338], [MAIN, 338]] },
    { from: "triples", to: "done", label: "all done" }
  ],
  code: [
    "find_rings(pool, max_len):",
    "    rings ← empty list",
    "    # 2-way swaps",
    "    for each pair a < b:",
    "        if a → b and b → a:",
    "            add the swap (a, b)",
    "    # 3-way rings (only if max_len is 3)",
    "    for each pair a < b with a → b:",
    "        for each c (c > a, c is not b):",
    "            if b → c and c → a:",
    "                add the ring (a, b, c)",
    "    return rings          # swaps first, then rings"
  ],
  steps: [
    {
      node: "start",
      say: "Start from the pool's 17 arrows. A ring is a loop of arrows that comes back to where it started.",
      example: { label: "Arrows", chips: chipsOf(DEMO_ARROWS, "on") }
    },
    { node: "pairs", say: "First pair: a = 1, b = 2.", example: { label: "This pair", chips: [{ text: "a = 1", state: "on" }, { text: "b = 2", state: "on" }] } },
    {
      node: "swap",
      say: "There is no arrow 1 → 2, so this is not a swap.",
      example: { label: "Check", chips: [{ text: "1→2 missing", state: "red" }] }
    },
    { node: "pairs", say: "Next pair: a = 1, b = 4.", example: { label: "This pair", chips: [{ text: "a = 1", state: "on" }, { text: "b = 4", state: "on" }] } },
    {
      node: "swap",
      say: "1 → 4 and 4 → 1 both exist. Family 1's donor gives to 4's patient, and 4's donor gives back.",
      example: { label: "Check", chips: [{ text: "1→4", state: "on" }, { text: "4→1", state: "on" }] }
    },
    { node: "addSwap", say: "So (1, 4) is a 2-way swap.", example: { label: "Rings so far", chips: [{ text: "(1, 4)", state: "red" }] } },
    {
      node: "pairs",
      say: "We check every pair the same way and find 4 swaps.",
      example: { label: "Rings so far", chips: chipsOf(SWAPS, "on") }
    },
    {
      node: "triples",
      say: "Now the 3-way rings. a = 1 finds nothing, so skip to a = 2, b = 3 (2 → 3 exists), and try c = 4.",
      example: { label: "Trying", chips: [{ text: "a = 2", state: "on" }, { text: "b = 3", state: "on" }, { text: "c = 4", state: "on" }] }
    },
    {
      node: "ring",
      say: "3 → 4 and 4 → 2 both exist, so the loop 2 → 3 → 4 → 2 closes.",
      example: { label: "Check", chips: [{ text: "2→3", state: "on" }, { text: "3→4", state: "on" }, { text: "4→2", state: "on" }] }
    },
    {
      node: "addRing",
      say: "So (2, 3, 4) is a 3-way ring.",
      example: { label: "Rings so far", chips: chipsOf(SWAPS, "on").concat([{ text: "(2, 3, 4)", state: "red" }]) }
    },
    { node: "triples", say: "Same a and b, next c = 5.", example: { label: "Trying", chips: [{ text: "a = 2", state: "on" }, { text: "b = 3", state: "on" }, { text: "c = 5", state: "on" }] } },
    {
      node: "ring",
      say: "3 → 5 exists, but 5 → 2 does not. The loop does not close.",
      example: { label: "Check", chips: [{ text: "2→3", state: "on" }, { text: "3→5", state: "on" }, { text: "5→2 missing", state: "red" }] }
    },
    {
      node: "triples",
      say: "We try every a, b and c the same way. 3 rings close.",
      example: { label: "Rings so far", chips: chipsOf(SWAPS, "on").concat(chipsOf(THREE_RINGS, "on")) }
    },
    {
      node: "done",
      say: "7 in total: 4 swaps, then 3 rings. Now a solver must pick which ones to carry out (charts 4a, 4b, 4c).",
      example: { label: "7 rings", chips: chipsOf(ALL_RINGS, "on") }
    }
  ]
};

// =====================================================================================
// 4a. Greedy (greedy.py)
// =====================================================================================

const SORTED_RINGS = THREE_RINGS.concat(SWAPS);

const GREEDY = {
  id: "greedy",
  number: "4a",
  title: "Greedy solver",
  file: "kidney_swap/greedy.py",
  summary: "Sort the rings best first, and take each one that does not clash. Fast, but not always the best.",
  width: 720,
  height: 660,
  nodes: [
    { id: "start", kind: "start", x: MAIN, y: 40, text: "Start", code: "solve(rings, p)", lines: [1] },
    { id: "score", kind: "step", x: MAIN, y: 145, text: "Score each ring", code: "k × pᵏ", lines: [2] },
    { id: "sort", kind: "step", x: MAIN, y: 250, text: "Sort, best first", code: "highest score first", lines: [3, 4] },
    { id: "loop", kind: "loop", x: MAIN, y: 360, text: "Next ring", code: "in sorted order", lines: [5] },
    { id: "clash", kind: "decision", x: MAIN, y: 480, text: "Any family\nalready used?", lines: [6, 7] },
    { id: "take", kind: "step", x: MAIN, y: 600, text: "Take it", code: "add to plan, mark used", lines: [8, 9, 10] },
    { id: "done", kind: "end", x: SIDE, y: 360, text: "Return plan", lines: [11] }
  ],
  edges: [
    { from: "start", to: "score" },
    { from: "score", to: "sort" },
    { from: "sort", to: "loop" },
    { from: "loop", to: "clash", label: "next" },
    { from: "loop", to: "done", label: "all done", exit: "right", enter: "left" },
    { from: "clash", to: "loop", label: "yes · skip", exit: "left", enter: "top", via: [[LEFT_LANE, 480], [LEFT_LANE, 305], [MAIN, 305]] },
    { from: "clash", to: "take", label: "no" },
    { from: "take", to: "loop", exit: "left", enter: "top", via: [[LEFT_LANE, 600], [LEFT_LANE, 305], [MAIN, 305]] }
  ],
  code: [
    "greedy_solve(rings, p):",
    "    score each ring: size × p ** size",
    "    sort the rings, best score first",
    "    plan ← empty list,  used ← empty set",
    "    for each ring, in that order:",
    "        if any family in the ring is in used:",
    "            skip it",
    "        else:",
    "            add the ring to plan",
    "            add its families to used",
    "    return plan"
  ],
  steps: [
    {
      node: "start",
      say: "Pick rings from the 7 in the demo pool. Here every test passes: p = 1.0.",
      example: { label: "7 rings, p = 1.0", chips: chipsOf(ALL_RINGS, "on") }
    },
    {
      node: "score",
      say: "A ring of k families is worth k × pᵏ expected transplants. At p = 1, a swap is worth 2 and a ring 3.",
      example: { label: "Scores", rows: [{ label: "2-way swap", value: "2 × 1² = 2" }, { label: "3-way ring", value: "3 × 1³ = 3" }] }
    },
    {
      node: "sort",
      say: "Sort them, best score first. The 3-way rings come to the front.",
      example: { label: "Sorted", chips: chipsOf(SORTED_RINGS, "on") }
    },
    { node: "loop", say: "First ring: (2, 3, 4), worth 3.", example: { label: "Looking at", chips: [{ text: "(2, 3, 4)", state: "red" }] } },
    { node: "clash", say: "Nothing is used yet, so no clash.", example: { label: "Used families", rows: [{ label: "used", value: "none" }] } },
    {
      node: "take",
      say: "Take it. Families 2, 3 and 4 are now used.",
      example: { label: "Plan", chips: [{ text: "(2, 3, 4)", state: "red" }], rows: [{ label: "used", value: "2, 3, 4" }] }
    },
    { node: "loop", say: "Next ring: (2, 5, 3).", example: { label: "Looking at", chips: [{ text: "(2, 5, 3)", state: "on" }] } },
    { node: "clash", say: "2 and 3 are already used. Skip it.", example: { label: "Clash", chips: [{ text: "(2, 5, 3)", state: "dim" }], rows: [{ label: "used", value: "2, 3, 4", state: "red" }] } },
    { node: "loop", say: "Skip ahead to (1, 4), worth 2.", example: { label: "Looking at", chips: [{ text: "(1, 4)", state: "on" }] } },
    { node: "clash", say: "4 is already used. Skip it.", example: { label: "Clash", chips: [{ text: "(1, 4)", state: "dim" }], rows: [{ label: "used", value: "2, 3, 4", state: "red" }] } },
    {
      node: "loop",
      say: "Every ring left shares 2, 3 or 4 with the plan, so all of them are skipped.",
      example: { label: "Skipped", chips: chipsOf(["(2, 5, 4)", "(1, 4)", "(2, 3)", "(2, 4)", "(3, 5)"], "dim") }
    },
    {
      node: "done",
      say: "Greedy's plan: (2, 3, 4) = 3 transplants. But (1, 4) + (2, 5, 3) gives 5. Greedy is fast, but it can miss the best plan.",
      example: {
        label: "Result",
        chips: [{ text: "(2, 3, 4)", state: "on" }],
        rows: [
          { label: "greedy", value: "3 transplants", state: "red" },
          { label: "best possible", value: "5 transplants" }
        ],
        note: "That is why we also wrote an exact solver (4b) and an ILP (4c)."
      }
    }
  ]
};

// =====================================================================================
// 4b. Exact (exact.py, best_from)
// =====================================================================================

const EXACT = {
  id: "exact",
  number: "4b",
  title: "Exact solver",
  file: "kidney_swap/exact.py",
  summary: "Recursion: for each ring, try skipping it and taking it, and keep the better. Always the best, but slow.",
  width: 720,
  height: 925,
  nodes: [
    { id: "start", kind: "start", x: MAIN, y: 40, text: "Start", code: "best_from(start, used)", lines: [1] },
    { id: "none", kind: "decision", x: MAIN, y: 155, text: "No rings left?", lines: [2] },
    { id: "zero", kind: "end", x: SIDE, y: 155, text: "Return 0", code: "nothing to add", lines: [2] },
    { id: "skip", kind: "step", x: MAIN, y: 275, text: "Option 1: skip the ring", code: "best_from(start+1, used)", lines: [3, 4], badge: "calls itself" },
    { id: "clash", kind: "decision", x: MAIN, y: 395, text: "Ring clashes\nwith used?", lines: [5] },
    { id: "bound", kind: "decision", x: MAIN, y: 520, text: "Best case for taking\n≤ skip?", lines: [7, 8] },
    { id: "take", kind: "step", x: MAIN, y: 640, text: "Option 2: take the ring", code: "value + best_from(…)", lines: [10, 11], badge: "calls itself" },
    { id: "compare", kind: "decision", x: MAIN, y: 760, text: "take > skip?", lines: [12] },
    { id: "returnTake", kind: "end", x: MAIN, y: 875, text: "Return take", lines: [12] },
    { id: "returnSkip", kind: "end", x: SIDE, y: 520, text: "Return skip", lines: [6, 9, 13] }
  ],
  edges: [
    { from: "start", to: "none" },
    { from: "none", to: "zero", label: "yes", exit: "right", enter: "left" },
    { from: "none", to: "skip", label: "no" },
    { from: "skip", to: "clash" },
    { from: "clash", to: "returnSkip", label: "yes", exit: "right", enter: "top" },
    { from: "clash", to: "bound", label: "no" },
    { from: "bound", to: "returnSkip", label: "yes", exit: "right", enter: "left" },
    { from: "bound", to: "take", label: "no" },
    { from: "take", to: "compare" },
    { from: "compare", to: "returnTake", label: "yes" },
    { from: "compare", to: "returnSkip", label: "no", exit: "right", enter: "bottom" }
  ],
  code: [
    "best_from(start, used):",
    "    if there are no rings left: return 0, []",
    "    # option 1: skip this ring",
    "    skip ← best_from(start + 1, used)",
    "    if the ring shares a family with used:",
    "        return skip",
    "    # the bound: can taking it even win?",
    "    if ring value + most the rest could add ≤ skip:",
    "        return skip",
    "    # option 2: take this ring",
    "    take ← ring value + best_from(start + 1, used + ring)",
    "    if take > skip: return take",
    "    else: return skip"
  ],
  steps: [
    {
      node: "start",
      say: "Call best_from(0, []) on the 7 rings, at p = 1. It looks at one ring at a time, starting with (1, 4).",
      example: { label: "Rings, in order", chips: [{ text: "(1, 4)", state: "red" }].concat(chipsOf(ALL_RINGS.slice(1), "on")) }
    },
    { node: "none", say: "7 rings are left, so keep going.", example: { label: "Rings left", rows: [{ label: "from ring 0", value: "7 rings" }] } },
    {
      node: "skip",
      say: "Option 1: skip (1, 4). The function calls itself on the other 6 rings. That call runs this same chart on a smaller problem, and finds (2, 4) + (3, 5) = 4.",
      example: { label: "Skip (1, 4)", chips: [{ text: "(2, 4)", state: "on" }, { text: "(3, 5)", state: "on" }], rows: [{ label: "skip", value: "4" }] }
    },
    {
      node: "clash",
      say: "No family is used yet, so (1, 4) could be taken.",
      example: { label: "Used families", rows: [{ label: "used", value: "none" }] }
    },
    {
      node: "bound",
      say: "Before the slow search, a quick guess: the best taking could ever give is 2 + 3 = 5 (families 2, 3 and 5 can add at most 1 each). 5 is more than 4, so taking might win. Keep going.",
      example: {
        label: "The bound",
        rows: [
          { label: "best case for taking", value: "2 + 3 = 5" },
          { label: "skip", value: "4" }
        ],
        note: "When the best case cannot beat skip, the solver stops here. This saves most of the work."
      }
    },
    {
      node: "take",
      say: "Option 2: take (1, 4), then call itself on the rest with 1 and 4 used. The best of what is left is (2, 5, 3) = 3. So take = 2 + 3 = 5.",
      example: { label: "Take (1, 4)", chips: [{ text: "(1, 4)", state: "red" }, { text: "(2, 5, 3)", state: "on" }], rows: [{ label: "take", value: "2 + 3 = 5" }] }
    },
    {
      node: "compare",
      say: "5 is more than 4, so taking wins.",
      example: { label: "Compare", rows: [{ label: "take", value: "5", state: "red" }, { label: "skip", value: "4" }] }
    },
    {
      node: "returnTake",
      say: "Best plan: (1, 4) + (2, 5, 3) = 5 transplants. Greedy found 3. Exact always finds the best, but it gets too slow past about 15 families.",
      example: {
        label: "Result",
        chips: [{ text: "(1, 4)", state: "on" }, { text: "(2, 5, 3)", state: "on" }],
        rows: [{ label: "exact", value: "5 transplants", state: "red" }, { label: "greedy", value: "3 transplants" }]
      }
    }
  ]
};

// =====================================================================================
// 4c. ILP (ilp.py)
// =====================================================================================

const ILP_VARIABLES = [
  { label: "x1", value: "(1, 4)" },
  { label: "x2", value: "(2, 3)" },
  { label: "x3", value: "(2, 4)" },
  { label: "x4", value: "(3, 5)" },
  { label: "x5", value: "(2, 3, 4)" },
  { label: "x6", value: "(2, 5, 3)" },
  { label: "x7", value: "(2, 5, 4)" }
];

const ILP = {
  id: "ilp",
  number: "4c",
  title: "ILP solver",
  file: "kidney_swap/ilp.py",
  summary: "Write the choice as yes/no variables and rules, and let a solver library (HiGHS) find the best.",
  width: 720,
  height: 950,
  nodes: [
    { id: "start", kind: "start", x: MAIN, y: 40, text: "Start", code: "solve(rings, p)", lines: [1] },
    { id: "empty", kind: "decision", x: MAIN, y: 155, text: "No rings?", lines: [2] },
    { id: "returnEmpty", kind: "end", x: SIDE, y: 155, text: "Return []", code: "nothing to pick", lines: [2] },
    { id: "vars", kind: "step", x: MAIN, y: 270, text: "One yes/no per ring", code: "x[k] is 0 or 1", lines: [3] },
    { id: "goal", kind: "step", x: MAIN, y: 370, text: "Goal: most transplants", code: "maximise Σ value × x", lines: [4] },
    { id: "rules", kind: "step", x: MAIN, y: 470, text: "One ring per family", code: "Σ x ≤ 1 for each family", lines: [5, 6] },
    { id: "solve", kind: "step", x: MAIN, y: 570, text: "HiGHS finds the best", code: "pulp + HiGHS", lines: [7], badge: "library" },
    { id: "optimal", kind: "decision", x: MAIN, y: 685, text: "Status is\nOptimal?", lines: [8] },
    { id: "error", kind: "end", x: SIDE, y: 685, text: "Raise an error", code: "never trust a guess", lines: [8] },
    { id: "read", kind: "step", x: MAIN, y: 800, text: "Read the answer", code: "rings with x > 0.5", lines: [9] },
    { id: "done", kind: "end", x: MAIN, y: 900, text: "Return plan", lines: [10] }
  ],
  edges: [
    { from: "start", to: "empty" },
    { from: "empty", to: "returnEmpty", label: "yes", exit: "right", enter: "left" },
    { from: "empty", to: "vars", label: "no" },
    { from: "vars", to: "goal" },
    { from: "goal", to: "rules" },
    { from: "rules", to: "solve" },
    { from: "solve", to: "optimal" },
    { from: "optimal", to: "error", label: "no", exit: "right", enter: "left" },
    { from: "optimal", to: "read", label: "yes" },
    { from: "read", to: "done" }
  ],
  code: [
    "ilp_solve(rings, p):",
    "    if there are no rings: return []",
    "    x[k] ← a yes/no (0 or 1) variable for each ring k",
    "    maximise   Σ ring_value(ring k, p) × x[k]",
    "    for each family:",
    "        Σ x[k] over the rings it is in  ≤ 1",
    "    solve with HiGHS (through pulp)",
    "    if the status is not \"Optimal\": raise an error",
    "    plan ← every ring k with x[k] > 0.5",
    "    return plan"
  ],
  steps: [
    {
      node: "start",
      say: "The same 7 rings, at p = 1. This time we do not search ourselves. We describe the problem and a library solves it.",
      example: { label: "7 rings, p = 1.0", chips: chipsOf(ALL_RINGS, "on") }
    },
    { node: "empty", say: "There are 7 rings, so there is something to pick.", example: { label: "Rings", rows: [{ label: "count", value: "7" }] } },
    {
      node: "vars",
      say: "Give each ring a yes/no variable. x = 1 means take the ring, x = 0 means skip it.",
      example: { label: "Variables", rows: ILP_VARIABLES }
    },
    {
      node: "goal",
      say: "The goal: make the total value of the rings we take as big as possible. At p = 1, a swap is worth 2 and a ring 3.",
      example: { label: "Maximise", rows: [{ label: "score", value: "2x1 + 2x2 + 2x3 + 2x4 + 3x5 + 3x6 + 3x7" }] }
    },
    {
      node: "rules",
      say: "A donor has only one kidney, so each family can be in at most one ring we take. That gives one rule per family.",
      example: {
        label: "Rules",
        rows: [
          { label: "family 1", value: "x1 ≤ 1" },
          { label: "family 2", value: "x2 + x3 + x5 + x6 + x7 ≤ 1" },
          { label: "family 3", value: "x2 + x4 + x5 + x6 ≤ 1" },
          { label: "family 4", value: "x1 + x3 + x5 + x7 ≤ 1" },
          { label: "family 5", value: "x4 + x6 + x7 ≤ 1" }
        ],
        note: "Family 6 is in no ring, so it gets no rule."
      }
    },
    {
      node: "solve",
      say: "HiGHS (through the pulp library) finds the x values that give the highest score and break no rule.",
      example: {
        label: "HiGHS's answer",
        chips: [
          { text: "x1 = 1", state: "red" },
          { text: "x2 = 0", state: "dim" },
          { text: "x3 = 0", state: "dim" },
          { text: "x4 = 0", state: "dim" },
          { text: "x5 = 0", state: "dim" },
          { text: "x6 = 1", state: "red" },
          { text: "x7 = 0", state: "dim" }
        ]
      }
    },
    {
      node: "optimal",
      say: "We check that it is really the best answer, not just a good guess. If not, we stop with an error.",
      example: { label: "Status", rows: [{ label: "HiGHS says", value: "Optimal" }] }
    },
    {
      node: "read",
      say: "Every ring with x = 1 goes into the plan. We compare with 0.5, because the solver may say 0.9999999 instead of 1.",
      example: { label: "Plan", chips: [{ text: "(1, 4)", state: "red" }, { text: "(2, 5, 3)", state: "red" }] }
    },
    {
      node: "done",
      say: "5 transplants: the same answer as the exact solver. compare_solvers.py checks this on many random pools. The ILP is fast enough for 100 families, so main.py uses it.",
      example: {
        label: "Result",
        rows: [
          { label: "ILP", value: "5 transplants", state: "red" },
          { label: "exact", value: "5 transplants" },
          { label: "greedy", value: "3 transplants" }
        ]
      }
    }
  ]
};

// =====================================================================================
// 5. The sweep (sweep.py, run_sweep and find_crossover)
// =====================================================================================

const SWEEP_MAIN = 260;
const SWEEP_SIDE = 590;

const SWEEP = {
  id: "sweep",
  number: "5",
  title: "Sweep p, find p*",
  file: "kidney_swap/sweep.py",
  summary: "For each pool and each p, score three policies. Average them, then find where the 3-way gain drops under 5%.",
  width: 740,
  height: 720,
  nodes: [
    { id: "start", kind: "start", x: SWEEP_MAIN, y: 40, text: "Start", code: "run_sweep(pools, ps, ILP)", lines: [1] },
    { id: "pools", kind: "loop", x: SWEEP_MAIN, y: 150, text: "For each pool", code: POOL_COUNT + " pools", lines: [2] },
    { id: "rings", kind: "step", x: SWEEP_MAIN, y: 255, text: "Find its rings once", code: "find_rings(pool, 3)", lines: [3] },
    { id: "fixed", kind: "step", x: SWEEP_MAIN, y: 355, text: "Plans that ignore p", code: "2-way plan, count plan", lines: [4, 5] },
    { id: "ps", kind: "loop", x: SWEEP_MAIN, y: 460, text: "For each p", code: "1.0, 0.9, … 0.5", lines: [6] },
    { id: "expected", kind: "step", x: SWEEP_MAIN, y: 565, text: "Solve at this p", code: "solve(rings, p)", lines: [7] },
    { id: "add", kind: "step", x: SWEEP_MAIN, y: 665, text: "Add up the 3 plans", code: "value at this p", lines: [8] },
    { id: "average", kind: "step", x: SWEEP_SIDE, y: 150, w: 230, text: "Average over pools", code: "one row per p", lines: [9, 10] },
    { id: "first", kind: "step", x: SWEEP_SIDE, y: 265, w: 230, text: "First p with\ngain under 5%", lines: [11, 12] },
    { id: "line", kind: "step", x: SWEEP_SIDE, y: 375, w: 230, text: "Straight line to\nthe p before it", lines: [13] },
    { id: "pstar", kind: "end", x: SWEEP_SIDE, y: 485, w: 230, text: "Return p*", code: "≈ " + crossoverText, lines: [14] }
  ],
  edges: [
    { from: "start", to: "pools" },
    { from: "pools", to: "rings", label: "next" },
    { from: "pools", to: "average", label: "all done", exit: "right", enter: "left" },
    { from: "rings", to: "fixed" },
    { from: "fixed", to: "ps" },
    { from: "ps", to: "expected", label: "next" },
    { from: "expected", to: "add" },
    { from: "add", to: "ps", exit: "right", enter: "top", via: [[430, 665], [430, 415], [SWEEP_MAIN, 415]] },
    { from: "ps", to: "pools", label: "all done", exit: "left", enter: "top", via: [[LEFT_LANE, 460], [LEFT_LANE, 98], [SWEEP_MAIN, 98]] },
    { from: "average", to: "first" },
    { from: "first", to: "line" },
    { from: "line", to: "pstar" }
  ],
  code: [
    "run_sweep(pools, p values, solver):",
    "    for each pool:",
    "        rings ← find_rings(pool, 3)        # rings do not depend on p",
    "        two_way_plan ← solve(only the swaps, p = 1)",
    "        count_plan ← solve(rings, p = 1)",
    "        for each p in 1.0, 0.9, … 0.5:",
    "            expected_plan ← solve(rings, p)",
    "            add each plan's value at p to that p's total",
    "    for each p: average ← total ÷ number of pools",
    "    gain ← (3-way − 2-way) ÷ 2-way × 100",
    "find_crossover(rows):",
    "    first row with gain < 5%  (if none: p* is none)",
    "    straight line between it and the row before",
    "    return p*, where the line crosses 5%"
  ],
  steps: [
    {
      node: "start",
      say: "Run the experiment on " + POOL_COUNT + " pools of " + FAMILY_COUNT + " families, for 6 values of p.",
      example: {
        label: "Three policies",
        rows: [
          { label: "2-way only", value: "swaps only" },
          { label: "3-way by count", value: "most transplants, ignores p" },
          { label: "3-way by expected", value: "most expected transplants at p" }
        ]
      }
    },
    { node: "pools", say: "Take the first pool (seed 0).", example: { label: "Pool", rows: [{ label: "pool", value: "1 of " + POOL_COUNT }] } },
    { node: "rings", say: "Find its rings once. They do not change with p.", example: { label: "Chart 3", rows: [{ label: "rings", value: "find_rings(pool, 3)" }] } },
    {
      node: "fixed",
      say: "Two plans are the same at every p. Every swap is worth the same, so the 2-way plan never changes. The count plan is picked as if p = 1. Solving them once saves time.",
      example: { label: "Solved once per pool", chips: [{ text: "2-way plan", state: "on" }, { text: "count plan", state: "on" }] }
    },
    { node: "ps", say: "Now p = 1.0.", example: { label: "p", chips: [{ text: "1.0", state: "red" }].concat(chipsOf(["0.9", "0.8", "0.7", "0.6", "0.5"], "dim")) } },
    {
      node: "expected",
      say: "Only the expected-value plan changes with p, so only this one is solved inside the loop.",
      example: { label: "Solved for each p", chips: [{ text: "expected plan", state: "red" }] }
    },
    {
      node: "add",
      say: "Score all three plans at this p (each ring is worth k × pᵏ) and add them to this p's totals.",
      example: { label: "Totals at p = 1.0", rows: [{ label: "2-way", value: "+ this pool" }, { label: "3-way by count", value: "+ this pool" }, { label: "3-way by expected", value: "+ this pool" }] }
    },
    {
      node: "ps",
      say: "Next p = 0.9, and so on down to 0.5.",
      example: { label: "p", chips: chipsOf(["1.0"], "on").concat([{ text: "0.9", state: "red" }]).concat(chipsOf(["0.8", "0.7", "0.6", "0.5"], "dim")) }
    },
    {
      node: "pools",
      say: "Then the next pool, and the next, until all " + POOL_COUNT + " are done.",
      example: { label: "Pool", rows: [{ label: "pools", value: POOL_COUNT + " of " + POOL_COUNT }] }
    },
    {
      node: "average",
      say: "Divide by the number of pools. Gain = how many more transplants 3-way rings give than 2-way only, in %.",
      example: { label: "Average transplants · 2-way → 3-way, gain", rows: GAIN_ROWS }
    },
    { node: "first", say: firstUnderSay, example: { label: "Gain at each p", rows: GAIN_ROWS } },
    { node: "line", say: lineSay, example: { label: "The straight line", rows: lineRows } },
    {
      node: "pstar",
      say: "p* ≈ " + crossoverText + ". Above it, 3-way rings add " + THRESHOLD + "% or more. Below it, 2-way swaps are nearly as good.",
      example: { label: "Our answer", rows: [{ label: "p*", value: "≈ " + crossoverText, state: "red" }] }
    }
  ]
};

// The list, in the order the page shows it.
const FLOWCHARTS = [WHOLE, MAKE_POOL, ARROWS, FIND_RINGS, GREEDY, EXACT, ILP, SWEEP];

export default FLOWCHARTS;

// Find one flowchart by its id ("greedy", "ilp", ...). Returns null if there is none.
export function findFlowchart(id) {
  for (const chart of FLOWCHARTS) {
    if (chart.id === id) {
      return chart;
    }
  }
  return null;
}
