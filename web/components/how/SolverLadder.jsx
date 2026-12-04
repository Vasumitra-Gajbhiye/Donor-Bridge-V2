"use client";

// SolverLadder.jsx: the four ways to pick a plan, from the simplest idea to the one we use.
//
// For each: a small drawing, the idea in a few words, whether it always finds the best plan,
// and how long it takes on a pool of 100 families (from timing.py, via data/results.json).

import RESULTS from "@/lib/results";
import { Comet } from "@/components/how/Sketch";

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

// A small moving drawing for each solver (72 wide, 48 tall).
function SolverGlyph({ kind }) {
  let drawing = null;

  if (kind === "brute") {
    // A wall of tiny squares, each one a set of rings. They flicker on and off: trying them all.
    const boxes = [];
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 10; column++) {
        // A jumbled order, so the flicker looks random but is the same every time.
        const order = (row * 7 + column * 13) % 17;
        boxes.push(
          <rect
            key={row + "-" + column}
            className="sl-try"
            x={2 + column * 7}
            y={6 + row * 7}
            width="4"
            height="4"
            style={{ "--o": order }}
          />
        );
      }
    }
    drawing = <>{boxes}</>;
  }

  if (kind === "greedy") {
    // Rings sorted by size. Greedy grabs the biggest (red) without looking further.
    drawing = (
      <>
        <rect className="sl-bar on" x="6" y="12" width="11" height="32" />
        <rect className="sl-bar" x="22" y="20" width="11" height="24" />
        <rect className="sl-bar" x="38" y="26" width="11" height="18" />
        <rect className="sl-bar" x="54" y="32" width="11" height="12" />
        <path className="sl-grab" d="M11.5 2 L11.5 8 M8 5 L11.5 8.5 L15 5" />
      </>
    );
  }

  if (kind === "exact") {
    // A take-or-skip tree, and a pulse walking down the best path.
    const best = "M36 6 L54 22 L46 42";
    drawing = (
      <>
        <path className="sc-line faint" d="M36 6 L18 22 M18 22 L10 42 M18 22 L26 42 M54 22 L62 42" />
        <path className="sc-line red" d={best} />
        <Comet d={best} order={0} className="slow bright" />
        <circle className="sl-node" cx="36" cy="6" r="2.5" />
        <circle className="sl-node" cx="18" cy="22" r="2.5" />
        <circle className="sl-node red" cx="54" cy="22" r="2.5" />
        <rect className="sl-leaf" x="7" y="39" width="6" height="6" />
        <rect className="sl-leaf" x="23" y="39" width="6" height="6" />
        <rect className="sl-leaf red" x="43" y="39" width="6" height="6" />
        <rect className="sl-leaf" x="59" y="39" width="6" height="6" />
      </>
    );
  }

  if (kind === "ilp") {
    // The ILP picture: every allowed plan is a dot inside a shape (the "feasible region").
    // A dashed line slides across (left to right is "more transplants"),
    // and the last dot it touches (red) is the best plan.
    const corners = "M6 42 L8 18 L30 6 L58 12 L66 40 Z";
    const dots = [];
    for (let row = 0; row < 5; row++) {
      for (let column = 0; column < 8; column++) {
        const x = 10 + column * 8;
        const y = 10 + row * 8;
        dots.push(<circle key={row + "-" + column} className="sl-lattice" cx={x} cy={y} r="1" />);
      }
    }
    drawing = (
      <>
        <defs>
          <clipPath id="hiw-ilp-region">
            <path d={corners} />
          </clipPath>
        </defs>
        <path className="sl-region" d={corners} />
        <g clipPath="url(#hiw-ilp-region)">{dots}</g>
        <g className="sl-sweep">
          <path className="sc-line red dashed" d="M52 -2 L67 48" />
        </g>
        <circle className="sl-best-ring" cx="58" cy="18" r="3" />
        <circle className="sl-best" cx="58" cy="18" r="2.2" />
      </>
    );
  }

  return (
    <svg className="hiw-icon small" viewBox="0 0 72 48" aria-hidden="true">
      {drawing}
    </svg>
  );
}
