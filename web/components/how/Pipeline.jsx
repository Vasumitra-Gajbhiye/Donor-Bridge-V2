"use client";

// Pipeline.jsx: the five steps of the program, left to right, one file (and one owner) each.
//
// A red pulse runs along the line between the steps. Tap a step to see its plan (the
// pseudocode we wrote before coding). While nobody has tapped, the steps take turns by themselves.

import { useEffect, useState } from "react";
import RESULTS from "@/lib/results";
import { reduceMotion } from "@/lib/motion";

const STEPS = [
  {
    key: "pool",
    name: "Make families",
    file: "pool.py",
    owner: "Generator",
    plan: [
      "for each family:",
      "    pick a blood group for the patient and the donor",
      "    keep the family only if its own donor can't give"
    ]
  },
  {
    key: "rings",
    name: "Find rings",
    file: "rings.py",
    owner: "Matching",
    plan: [
      "arrow i → j  if i's donor can give to j's patient",
      "2-way swap:  a → b → a",
      "3-way ring:  a → b → c → a"
    ]
  },
  {
    key: "value",
    name: "Score rings",
    file: "rings.py",
    owner: "Matching",
    plan: [
      "a ring of k families needs all k final tests to pass",
      "value of the ring = k × p^k"
    ]
  },
  {
    key: "plan",
    name: "Pick a plan",
    file: "greedy · exact · ilp",
    owner: "Heuristics + Lead",
    plan: [
      "choose the rings with the biggest total value",
      "rule: no family in two rings"
    ]
  },
  {
    key: "sweep",
    name: "Sweep p",
    file: "sweep.py",
    owner: "Simulation",
    plan: [
      "for p = 1.0, 0.9, ... 0.5:",
      "    best 2-way plan vs best 3-way plan, over " + RESULTS.sweep.pools + " pools",
      "cut-off = first p where rings add less than " + RESULTS.sweep.threshold + "%"
    ]
  }
];

export default function Pipeline({ active }) {
  const [shown, setShown] = useState(0);
  const [userPicked, setUserPicked] = useState(false);

  // While the screen is in view and nobody has tapped a step, move on every 3 seconds.
  useEffect(() => {
    if (!active || userPicked || reduceMotion()) {
      return;
    }
    const timer = setInterval(() => {
      setShown((index) => (index + 1) % STEPS.length);
    }, 3000);
    return () => clearInterval(timer);
  }, [active, userPicked]);

  function pick(index) {
    setShown(index);
    setUserPicked(true);
  }

  const step = STEPS[shown];

  return (
    <div className="hiw-pipeline">
      <div className="hiw-flow">
        <div className="hiw-flow-track" aria-hidden="true"><i></i></div>
        {STEPS.map((oneStep, index) => {
          let className = "hiw-node fx";
          if (index === shown) {
            className = className + " on";
          }
          return (
            <button
              key={oneStep.key}
              className={className}
              style={{ "--i": index + 3 }}
              aria-pressed={index === shown}
              onClick={() => pick(index)}
            >
              <span className="hiw-node-glyph"><StepGlyph kind={oneStep.key} /></span>
              <span className="micro num">0{index + 1}</span>
              <b>{oneStep.name}</b>
              <span className="mono hiw-file">{oneStep.file}</span>
            </button>
          );
        })}
      </div>

      <div className="hiw-code glass fx" style={{ "--i": 9 }}>
        <div className="panel-label">
          <span className="micro on">{step.file}</span>
          <span className="micro">{step.owner}</span>
        </div>
        {/* The key makes the lines fade in again each time the step changes */}
        <pre className="mono hiw-code-lines" key={step.key}>
          {step.plan.map((line, index) => (
            <span key={index} style={{ "--i": index }}>{line}</span>
          ))}
        </pre>
      </div>
    </div>
  );
}

// A small drawing for each step.
function StepGlyph({ kind }) {
  let drawing = null;

  if (kind === "pool") {
    // A grid of families.
    const boxes = [];
    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 4; column++) {
        boxes.push(<rect key={row + "-" + column} className="box" x={8 + column * 14} y={6 + row * 13} width="7" height="7" />);
      }
    }
    drawing = <>{boxes}</>;
  }
  if (kind === "rings") {
    // Four families with faint arrows, and one ring of three lit up.
    drawing = (
      <>
        <path className="faint" d="M12 10 L60 10 M12 10 L36 40 M60 10 L36 40 M12 10 L60 40" />
        <path className="red" d="M60 10 L36 40 L12 10 Z" />
        <rect className="box" x="8" y="6" width="8" height="8" />
        <rect className="box" x="56" y="6" width="8" height="8" />
        <rect className="box" x="32" y="36" width="8" height="8" />
      </>
    );
  }
  if (kind === "value") {
    // Three tests that must all pass.
    drawing = (
      <>
        <rect className="ink" x="6" y="14" width="16" height="16" />
        <rect className="ink" x="28" y="14" width="16" height="16" />
        <rect className="red" x="50" y="14" width="16" height="16" />
        <path className="ink" d="M10 22 L13 26 L19 18 M32 22 L35 26 L41 18 M54 22 L57 26 L63 18" />
      </>
    );
  }
  if (kind === "plan") {
    // Six families: one swap (white) and one ring (red) chosen, none shared.
    drawing = (
      <>
        <path className="ink" d="M10 24 L26 24" />
        <path className="red" d="M42 8 L64 24 L42 40 Z" />
        <rect className="box" x="6" y="20" width="8" height="8" />
        <rect className="box" x="22" y="20" width="8" height="8" />
        <rect className="box" x="38" y="4" width="8" height="8" />
        <rect className="box" x="60" y="20" width="8" height="8" />
        <rect className="box" x="38" y="36" width="8" height="8" />
      </>
    );
  }
  if (kind === "sweep") {
    // The gain falling as p falls, and the dashed cut-off.
    drawing = (
      <>
        <path className="faint" d="M6 44 L68 44 M6 4 L6 44" />
        <path className="ink" d="M8 10 L22 18 L36 26 L50 34 L66 36" />
        <path className="red dashed" d="M30 4 L30 44" />
      </>
    );
  }

  return (
    <svg className="hiw-icon" viewBox="0 0 72 48" aria-hidden="true">
      {drawing}
    </svg>
  );
}
