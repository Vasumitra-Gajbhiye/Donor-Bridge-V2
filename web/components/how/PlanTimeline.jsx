"use client";

// PlanTimeline.jsx: the plan came before the code.
//
// Four moments from the git history, drawn as a git graph down the left side:
//   - the main line, with one commit dot per moment,
//   - the 51 minutes between "plan and checks" and "first code" marked in red,
//   - each teammate's branch splitting off main and merging back in as a pull request
//     (Generator, Matching and Heuristics on 25 Nov, Simulation two days later).
// (The plan itself was drafted in October, after a quick prototype; the small note says so.)

import { useLayoutEffect, useRef, useState } from "react";

const EVENTS = [
  { when: "22 Nov · 21:10", what: "Plan, pseudocode and a check for every file" },
  { when: "22 Nov · 22:01", what: "First solver code", gap: "51 min later" },
  { when: "25 Nov", what: "Each teammate's own file, one pull request each" },
  { when: "3 Dec", what: "Upgrades: back-ups, realistic pools, timing" }
];

// Where the lines run, measured from the left of the drawing.
const MAIN_X = 10;
// One lane per teammate's branch. `mergesLate` means it merged after 25 Nov (Simulation, 27 Nov).
const BRANCHES = [
  { name: "Generator", x: 28, mergesLate: false },
  { name: "Matching", x: 42, mergesLate: false },
  { name: "Heuristics", x: 56, mergesLate: false },
  { name: "Simulation", x: 70, mergesLate: true }
];

// A branch leaves the main line at `forkY`, runs down its own lane, and joins main again at `mergeY`.
function branchPath(laneX, forkY, mergeY) {
  return (
    "M" + MAIN_X + " " + forkY +
    " C" + MAIN_X + " " + (forkY + 10) + ", " + laneX + " " + (forkY + 4) + ", " + laneX + " " + (forkY + 14) +
    " L" + laneX + " " + (mergeY - 14) +
    " C" + laneX + " " + (mergeY - 4) + ", " + MAIN_X + " " + (mergeY - 10) + ", " + MAIN_X + " " + mergeY
  );
}

export default function PlanTimeline() {
  const wrapRef = useRef(null);
  // The height (in pixels) of each moment's dot, measured from the page once it is laid out.
  const [rowYs, setRowYs] = useState(null);

  useLayoutEffect(() => {
    const wrap = wrapRef.current;
    function measure() {
      const ys = [];
      for (const event of wrap.querySelectorAll(".hiw-event")) {
        ys.push(event.offsetTop + 29);
      }
      setRowYs(ys);
    }
    measure();
    // Measure again whenever the panel changes size (the text may wrap differently).
    const observer = new ResizeObserver(measure);
    observer.observe(wrap);
    return () => observer.disconnect();
  }, []);

  let graph = null;
  if (rowYs !== null && rowYs.length === EVENTS.length) {
    const planY = rowYs[0];
    const codeY = rowYs[1];
    const pullsY = rowYs[2];
    const upgradesY = rowYs[3];

    const branchLines = [];
    const branchDots = [];
    for (let index = 0; index < BRANCHES.length; index++) {
      const branch = BRANCHES[index];
      const forkY = codeY + 6 + index * 2;
      let mergeY = pullsY;
      if (branch.mergesLate) {
        mergeY = pullsY + (upgradesY - pullsY) * 0.45;
      }
      branchLines.push(
        <path key={branch.name} className="g-branch" d={branchPath(branch.x, forkY, mergeY)} pathLength="100" style={{ "--o": index }}>
          <title>{branch.name}</title>
        </path>
      );
      // A commit on each branch, half way down its lane.
      branchDots.push(
        <circle key={branch.name} className="g-commit small" cx={branch.x} cy={(forkY + mergeY) / 2} r="3" style={{ "--o": index + 2 }} />
      );
    }

    graph = (
      <svg className="hiw-git" aria-hidden="true">
        <path className="g-main" d={"M" + MAIN_X + " " + planY + " L" + MAIN_X + " " + (upgradesY + 30)} pathLength="100" />
        <path className="g-gap" d={"M" + MAIN_X + " " + planY + " L" + MAIN_X + " " + codeY} pathLength="100" />
        {branchLines}
        {branchDots}
        {rowYs.map((y, index) => (
          <g key={index} className={index === 0 ? "g-moment first" : "g-moment"} style={{ "--o": index * 2 }}>
            <circle className="g-halo" cx={MAIN_X} cy={y} r="9" />
            <circle className="g-commit" cx={MAIN_X} cy={y} r="5" />
          </g>
        ))}
      </svg>
    );
  }

  return (
    <div className="hiw-timeline" ref={wrapRef}>
      {graph}
      {EVENTS.map((event, index) => {
        let className = "hiw-event fx";
        if (index === 0) {
          className = className + " first";
        }
        return (
          <div className={className} key={event.when} style={{ "--i": index + 4 }}>
            <span className="micro on num">{event.when}</span>
            <b>{event.what}</b>
            {event.gap ? <span className="hiw-gap micro">{event.gap}</span> : null}
          </div>
        );
      })}
      <p className="hiw-note fx" style={{ "--i": 9 }}>Drafted in October, after a quick prototype.</p>
    </div>
  );
}
