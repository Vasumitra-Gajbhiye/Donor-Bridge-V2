"use client";

// Pipeline.jsx: the five steps of the program, left to right, one file (and one owner) each.
//
// A red pulse runs along the line between the steps. Tap a step to see its plan (the
// pseudocode we wrote before coding). While nobody has tapped, the steps take turns by themselves.

import { useEffect, useState } from "react";
import RESULTS from "@/lib/results";
import { reduceMotion } from "@/lib/motion";
import { Comet, FamilyPair } from "@/components/how/Sketch";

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
        <div className="hiw-flow-track" aria-hidden="true"><i></i><i></i><i></i></div>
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

// A small drawing for each step (96 wide, 56 tall). It plays its movement while its step is lit.
function StepGlyph({ kind }) {
  let drawing = null;

  if (kind === "pool") {
    // Families pop in one by one. Two are let go: their own donor could give, so they need no swap.
    const pairs = [];
    let order = 0;
    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 4; column++) {
        const x = 18 + column * 20;
        const y = 10 + row * 18;
        const letGo = (row === 0 && column === 2) || (row === 2 && column === 1);
        pairs.push(
          <g key={row + "-" + column} className={letGo ? "pg-pop gone" : "pg-pop"} style={{ "--o": order }}>
            <FamilyPair x={x} y={y} size={5} lit={!letGo} />
          </g>
        );
        order = order + 1;
      }
    }
    drawing = <>{pairs}</>;
  }

  if (kind === "rings") {
    // Five families and every arrow between them (faint). One ring of three lights up, with a pulse running round.
    const spots = [
      { x: 20, y: 12 },
      { x: 76, y: 12 },
      { x: 88, y: 42 },
      { x: 48, y: 48 },
      { x: 8, y: 42 }
    ];
    const web = "M20 12 L76 12 M20 12 L88 42 M76 12 L48 48 M8 42 L76 12 M8 42 L88 42 M20 12 L8 42";
    const ring = "M20 12 L48 48 L8 42 Z";
    const boxes = [];
    for (let i = 0; i < spots.length; i++) {
      boxes.push(<rect key={i} className="pg-box" x={spots[i].x - 4} y={spots[i].y - 4} width="8" height="8" />);
    }
    drawing = (
      <>
        <path className="sc-line faint" d={web} />
        <path className="sc-line red pg-draw" d={ring} pathLength="100" />
        <Comet d={ring} order={0} className="slow" />
        {boxes}
      </>
    );
  }

  if (kind === "value") {
    // A kidney must get through k tests in a row. Each gate lights as the pulse passes it.
    const gates = [];
    for (let i = 0; i < 3; i++) {
      const x = 16 + i * 28;
      gates.push(
        <g key={i} className="pg-gate" style={{ "--o": i }}>
          <rect x={x} y="10" width="16" height="22" />
          <text x={x + 8} y="25">p</text>
        </g>
      );
    }
    drawing = (
      <>
        <path className="sc-line faint" d="M2 21 L94 21" />
        {gates}
        <Comet d="M2 21 L94 21" order={0} className="slow" />
        <text className="pg-formula" x="48" y="50">k × p<tspan dy="-4" fontSize="7">k</tspan></text>
      </>
    );
  }

  if (kind === "plan") {
    // Several rings that overlap (dashed). The plan keeps a swap and a ring that share no family.
    drawing = (
      <>
        <path className="sc-line faint dashed" d="M30 30 L56 8 L56 50 Z M30 30 L70 30" />
        <path className="sc-line ink pg-draw" d="M10 30 L30 30" pathLength="100" />
        <path className="sc-line red pg-draw late" d="M56 8 L86 30 L56 50 Z" pathLength="100" />
        <rect className="pg-box on" x="6" y="26" width="8" height="8" />
        <rect className="pg-box on" x="26" y="26" width="8" height="8" />
        <rect className="pg-box on red" x="52" y="4" width="8" height="8" />
        <rect className="pg-box on red" x="82" y="26" width="8" height="8" />
        <rect className="pg-box on red" x="52" y="46" width="8" height="8" />
        <rect className="pg-box" x="66" y="26" width="8" height="8" />
      </>
    );
  }

  if (kind === "sweep") {
    // The gain from rings falls as p falls. A dot rides the curve, and the dashed cut-off waits for it.
    const curve = "M8 10 C30 12, 44 22, 56 34 S80 48, 92 50";
    drawing = (
      <>
        <path className="sc-line faint" d="M6 52 L94 52 M6 4 L6 52" />
        <path className="sc-line faint dashed" d="M6 40 L94 40" />
        <path className="sc-line ink pg-draw" d={curve} pathLength="100" />
        <Comet d={curve} order={0} className="slow" />
        <path className="sc-line red dashed pg-cut" d="M62 4 L62 52" />
      </>
    );
  }

  return (
    <svg className="hiw-glyph" viewBox="0 0 96 56" aria-hidden="true">
      {drawing}
    </svg>
  );
}
