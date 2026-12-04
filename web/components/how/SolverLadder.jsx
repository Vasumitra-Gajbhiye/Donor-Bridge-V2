"use client";

// SolverLadder.jsx: the four ways to pick a plan, from the simplest idea to the one we use.
//
// For each: a small drawing, the idea in a few words, whether it always finds the best plan,
// and how long it takes on a pool of 100 families (from timing.py, via data/results.json).

import RESULTS from "@/lib/results";

const timing = RESULTS.timing;
const biggestRow = timing.rows[timing.rows.length - 1];

// "2 ms" or "0.7 s".
function timeText(milliseconds) {
  if (milliseconds >= 1000) {
    return Number((milliseconds / 1000).toPrecision(2)) + " s";
  }
  return Number(milliseconds.toPrecision(1)) + " ms";
}

const SOLVERS = [
  {
    key: "brute",
    name: "Brute force",
    idea: "Try every set of rings",
    alwaysBest: true,
    time: <>2<sup>{biggestRow.rings}</sup> tries</>,
    role: ""
  },
  {
    key: "greedy",
    name: "Greedy",
    idea: "Biggest ring first",
    alwaysBest: false,
    time: timeText(biggestRow.greedy_ms),
    role: ""
  },
  {
    key: "exact",
    name: "Exact",
    idea: "Take or skip each ring",
    alwaysBest: true,
    time: "> " + timing.exact_time_limit_seconds + " s",
    role: "Checks"
  },
  {
    key: "ilp",
    name: "ILP",
    idea: "Hand it to a solver",
    alwaysBest: true,
    time: timeText(biggestRow.ilp_ms),
    role: "We use"
  }
];

export default function SolverLadder() {
  return (
    <div className="hiw-ladder">
      <div className="hiw-rung hiw-rung-head">
        <span></span>
        <span></span>
        <span className="micro">Always best?</span>
        <span className="micro">{biggestRow.families} families</span>
      </div>
      {SOLVERS.map((solver, index) => {
        let className = "hiw-rung fx";
        if (solver.key === "ilp") {
          className = className + " chosen";
        }
        return (
          <div className={className} key={solver.key} style={{ "--i": index + 4 }}>
            <SolverGlyph kind={solver.key} />
            <div className="hiw-rung-name">
              <b>{solver.name}</b>
              <span className="micro">{solver.idea}</span>
            </div>
            <span className="hiw-mark" aria-label={solver.alwaysBest ? "yes" : "no"}>
              {solver.alwaysBest ? <TickIcon /> : <CrossIcon />}
            </span>
            <span className="hiw-rung-time">
              <b className="num">{solver.time}</b>
              {solver.role ? <span className="micro hiw-role">{solver.role}</span> : null}
            </span>
          </div>
        );
      })}
    </div>
  );
}

function TickIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true"><path className="ink" d="M4 10 L8 14 L16 5" /></svg>
  );
}

function CrossIcon() {
  return (
    <svg viewBox="0 0 20 20" aria-hidden="true"><path className="red" d="M5 5 L15 15 M15 5 L5 15" /></svg>
  );
}

// A small drawing for each solver.
function SolverGlyph({ kind }) {
  let drawing = null;

  if (kind === "brute") {
    // Lots and lots of little boxes: every possible set.
    const boxes = [];
    for (let row = 0; row < 4; row++) {
      for (let column = 0; column < 8; column++) {
        boxes.push(<rect key={row + "-" + column} className="faint-fill" x={4 + column * 8} y={6 + row * 9} width="5" height="5" />);
      }
    }
    drawing = <>{boxes}</>;
  }
  if (kind === "greedy") {
    // Bars sorted biggest first; the first one is grabbed.
    drawing = (
      <>
        <rect className="red" x="6" y="8" width="10" height="34" />
        <rect className="ink" x="22" y="16" width="10" height="26" />
        <rect className="ink" x="38" y="24" width="10" height="18" />
        <rect className="ink" x="54" y="32" width="10" height="10" />
      </>
    );
  }
  if (kind === "exact") {
    // A small take-or-skip tree.
    drawing = (
      <>
        <path className="ink" d="M36 6 L18 22 M36 6 L54 22 M18 22 L10 40 M18 22 L26 40 M54 22 L46 40 M54 22 L62 40" />
        <path className="red" d="M36 6 L54 22 L46 40" />
      </>
    );
  }
  if (kind === "ilp") {
    // A box: rings go in, a plan comes out.
    drawing = (
      <>
        <path className="faint" d="M2 16 L20 16 M2 24 L20 24 M2 32 L20 32" />
        <rect className="ink" x="22" y="10" width="28" height="28" />
        <path className="red" d="M52 24 L70 24" />
        <path className="red" d="M64 19 L70 24 L64 29" />
      </>
    );
  }

  return (
    <svg className="hiw-icon small" viewBox="0 0 72 48" aria-hidden="true">
      {drawing}
    </svg>
  );
}
