"use client";

// DropCards.jsx: the "What if we drop one?" section of the Assumptions page.
//
// One card per thing we kept simple. Tap a card (or point at it) to flip it over.
// The back shows what changes when we drop that assumption, and a small tag says
// where that number comes from:
//   "Our code"      saved in data/results.json by web/export_results.py
//   "Research run"  a one-off run from our research report, not yet re-run in the repo
//   "Formula"       worked out from our code's numbers: p* = 2/3 + bar / (3 × gain at p = 1)
//   "Not measured"  we have not tested it

import { useState } from "react";
import RESULTS from "@/lib/results";
import { Comet, FamilyPair } from "@/components/how/Sketch";

const SOURCE_TEXT = {
  code: "Our code",
  research: "Research run",
  formula: "Formula",
  none: "Not measured"
};

// The cut-off p for a different bar (in %), from the formula. Null if rings never clear it.
function cutOffForBar(barPercent) {
  const gainAtOne = Number(RESULTS.sweep.rows[0].gain_by_expected);
  if (gainAtOne <= barPercent) {
    return null;
  }
  return 2 / 3 + barPercent / (3 * gainAtOne);
}

// "0.76", or "never" when there is no cut-off.
function pText(p) {
  if (p === null || p === undefined) {
    return "never";
  }
  return Number(p).toFixed(2);
}

// The numbers on the backs of the cards that come from our own code.
const realisticCutOff = pText(RESULTS.realistic.crossover);
const backupRows = RESULTS.backup.rows;
const lastBackupRow = backupRows[backupRows.length - 1];
const oPatients = Math.round(RESULTS.left_out.o_patients);
const oNeverMatched = Math.round(RESULTS.left_out.o_shortfall);

let backupBig = "No cut-off";
if (RESULTS.backup.crossover !== null) {
  backupBig = pText(RESULTS.backup.crossover);
}

// The pool size and the 5% bar come from data/results.json, so they match the Sweep page.
const poolFamilies = RESULTS.sweep.families;
const barPercent = Number(RESULTS.sweep.threshold);

const CARDS = [
  {
    key: "length",
    front: "Rings of 3 families at most",
    big: "≤ +1.1%",
    back: "is all that 4-way rings add",
    source: "research"
  },
  {
    key: "tissue",
    front: "One tissue chance for everyone",
    big: realisticCutOff,
    back: "cut-off p when some patients are hard to match",
    source: "code"
  },
  {
    key: "size",
    front: "One pool of " + poolFamilies + " families",
    big: "0.76 → 0.88",
    back: "cut-off p, from one hospital (10) to a national pool (200)",
    source: "research"
  },
  {
    key: "backup",
    front: "No back-up when a ring fails",
    big: backupBig,
    back: "with back-ups, rings add " + Math.round(lastBackupRow.gain_with_backup) + "% even at p = " + Number(lastBackupRow.p).toFixed(1),
    source: "code"
  },
  {
    key: "rounds",
    front: "One round of matching",
    big: "+5%",
    back: "rings still add when we match every month",
    source: "research"
  },
  {
    key: "bar",
    front: "Rings must add " + barPercent + "%",
    big: pText(cutOffForBar(3)) + " – " + pText(cutOffForBar(10)),
    back: "cut-off p with a 3% or a 10% bar",
    source: "formula"
  },
  {
    key: "fair",
    front: "Every patient counts the same",
    big: oNeverMatched + " of " + oPatients,
    back: "O patients (per " + poolFamilies + " families) that no plan can help",
    source: "code"
  },
  {
    key: "same",
    front: "Every test has the same p",
    big: "?",
    back: "real delays may hit a whole ring at once",
    source: "none"
  }
];

export default function DropCards() {
  // Which cards are turned over, e.g. { length: true }.
  const [flipped, setFlipped] = useState({});

  function flipOne(key) {
    const next = Object.assign({}, flipped);
    next[key] = !flipped[key];
    setFlipped(next);
  }

  // Turn every card over, or back again if they are all over already.
  function flipAll() {
    let allOver = true;
    for (const card of CARDS) {
      if (!flipped[card.key]) {
        allOver = false;
      }
    }
    const next = {};
    for (const card of CARDS) {
      next[card.key] = !allOver;
    }
    setFlipped(next);
  }

  return (
    <div className="hiw-cards-wrap">
      <div className="hiw-cards">
        {CARDS.map((card) => {
          let className = "hiw-card";
          if (flipped[card.key]) {
            className = className + " flipped";
          }
          return (
            <button
              key={card.key}
              className={className}
              aria-pressed={flipped[card.key] === true}
              onClick={() => flipOne(card.key)}
            >
              <span className="hiw-card-inner">
                <span className="hiw-face hiw-front">
                  <AssumptionScene kind={card.key} />
                  <b>{card.front}</b>
                </span>
                <span className="hiw-face hiw-back">
                  <b className="num">{card.big}</b>
                  <span className="hiw-back-line">{card.back}</span>
                  <span className={"hiw-tag " + card.source}>{SOURCE_TEXT[card.source]}</span>
                </span>
              </span>
            </button>
          );
        })}
      </div>
      <div className="hiw-cards-foot">
        <button className="text-btn" onClick={flipAll}>Flip all</button>
        <span className="micro">Tags say where each number comes from</span>
      </div>
    </div>
  );
}

// A small moving picture for the front of each card (160 wide, 64 tall).
// Each one loops gently while the screen is in view (the movement is in globals.css).
function AssumptionScene({ kind }) {
  let drawing = null;

  if (kind === "length") {
    // A ring of three families with pulses running round it.
    // A fourth family tries to join, and bounces off a red bar.
    const top = { x: 40, y: 14 };
    const right = { x: 64, y: 50 };
    const left = { x: 16, y: 50 };
    const ring = "M40 22 L60 44 M58 50 L22 50 M18 43 L36 21";
    drawing = (
      <>
        <path className="sc-line red" d={ring} />
        <Comet d="M40 22 L60 44" order={0} />
        <Comet d="M58 50 L22 50" order={1} />
        <Comet d="M18 43 L36 21" order={2} />
        <FamilyPair x={top.x} y={top.y} size={6} lit={true} />
        <FamilyPair x={right.x} y={right.y} size={6} lit={true} />
        <FamilyPair x={left.x} y={left.y} size={6} lit={true} />
        <path className="sc-wall" d="M92 18 L92 46" />
        <g className="sc-bounce">
          <path className="sc-line faint dashed" d="M98 32 L118 32" />
          <FamilyPair x={128} y={32} size={6} faded={true} />
        </g>
        <text className="sc-note" x="146" y="36">4th</text>
      </>
    );
  }

  if (kind === "tissue") {
    // Six patients, each with exactly the same chance (the same slice of a circle) of passing.
    const pies = [];
    for (let i = 0; i < 6; i++) {
      const x = 15 + i * 26;
      pies.push(
        <g key={i}>
          <circle className="sc-pie-back" cx={x} cy="30" r="9" />
          <circle className="sc-pie" cx={x} cy="30" r="9" pathLength="100" transform={"rotate(-90 " + x + " 30)"} />
          <circle className="sc-dot" cx={x} cy="30" r="2" />
          <text className="sc-note" x={x} y="56">p</text>
        </g>
      );
    }
    drawing = <>{pies}</>;
  }

  if (kind === "size") {
    // A hundred families packed in a sunflower pattern: one pool, always the same size.
    // A red ripple runs out from the middle, through every family in turn.
    // Each dot sits a little further out, turned by the "golden angle" (about 137.5 degrees).
    const dots = [];
    for (let i = 0; i < 100; i++) {
      const angle = i * 2.39996;
      const distance = 2.8 * Math.sqrt(i + 0.5);
      const x = 52 + Math.cos(angle) * distance;
      const y = 32 + Math.sin(angle) * distance;
      dots.push(<circle key={i} className="sc-seed" cx={x.toFixed(1)} cy={y.toFixed(1)} r="1.3" style={{ "--o": i }} />);
    }
    drawing = (
      <>
        <circle className="sc-line faint dashed" cx="52" cy="32" r="31" />
        {dots}
        <text className="sc-big" x="100" y="40">100</text>
      </>
    );
  }

  if (kind === "backup") {
    // A ring whose bottom arrow snaps. With no back-up, the whole ring goes dark.
    // On the right, an empty dashed slot where a back-up family would be.
    drawing = (
      <>
        <g className="sc-doomed">
          <path className="sc-line ink" d="M40 22 L60 44 M18 43 L36 21" />
          <path className="sc-snap" d="M58 50 L22 50" pathLength="100" />
          <FamilyPair x={40} y={14} size={6} lit={true} />
          <FamilyPair x={64} y={50} size={6} lit={true} />
          <FamilyPair x={16} y={50} size={6} lit={true} />
        </g>
        <g className="sc-crack">
          <path d="M36 44 L42 50 L37 56" />
          <path d="M44 45 L46 50 L43 55" />
        </g>
        <rect className="sc-line faint dashed" x="112" y="18" width="28" height="28" />
        <text className="sc-note" x="126" y="36">?</text>
        <path className="sc-line faint dashed" d="M76 32 L106 32" />
      </>
    );
  }

  if (kind === "rounds") {
    // Twelve months in a row. Matching happens in only one of them (the red pulse).
    const months = [];
    for (let i = 0; i < 12; i++) {
      const x = 14 + i * 12;
      let className = "sc-month";
      if (i === 3) {
        className = "sc-month on";
      }
      months.push(<rect key={i} className={className} x={x - 3} y="29" width="6" height="6" />);
    }
    drawing = (
      <>
        <path className="sc-line faint" d="M6 32 L152 32" />
        <path className="sc-line faint" d="M148 28 L153 32 L148 36" />
        {months}
        <circle className="sc-ripple" cx="50" cy="32" r="6" />
        <circle className="sc-ripple late" cx="50" cy="32" r="6" />
        <text className="sc-note" x="50" y="56">once</text>
      </>
    );
  }

  if (kind === "bar") {
    // Gains that shrink as p falls, and the red dashed bar they must clear.
    const heights = [40, 33, 26, 18, 11, 5];
    const bars = [];
    for (let i = 0; i < heights.length; i++) {
      let className = "sc-bar";
      if (58 - heights[i] > 30) {
        className = "sc-bar under";
      }
      bars.push(
        <rect key={i} className={className} x={10 + i * 22} y={58 - heights[i]} width="13" height={heights[i]} style={{ "--o": i }} />
      );
    }
    drawing = (
      <>
        <path className="sc-line faint" d="M4 58 L148 58" />
        {bars}
        <path className="sc-line red dashed" d="M4 30 L148 30" />
        <text className="sc-note red" x="156" y="33">5%</text>
      </>
    );
  }

  if (kind === "fair") {
    // Seven patients of different blood groups, all drawn the same size: each counts as one.
    const groups = ["O", "A", "B", "O", "AB", "B", "O"];
    const people = [];
    for (let i = 0; i < groups.length; i++) {
      const x = 12 + i * 22;
      people.push(
        <g key={i} className="sc-person" style={{ "--o": i }}>
          <circle cx={x} cy="16" r="5" />
          <path d={"M" + (x - 8) + " 40 Q" + (x - 8) + " 25 " + x + " 25 Q" + (x + 8) + " 25 " + (x + 8) + " 40 Z"} />
          <text className="sc-note" x={x} y="56">{groups[i]}</text>
        </g>
      );
    }
    drawing = (
      <>
        <path className="sc-line faint dashed" d="M2 8 L156 8" />
        {people}
      </>
    );
  }

  if (kind === "same") {
    // Four dials, all pointing at the same p, and swinging together.
    const dials = [];
    for (let i = 0; i < 4; i++) {
      const x = 22 + i * 38;
      dials.push(
        <g key={i}>
          <path className="sc-line faint" d={"M" + (x - 14) + " 44 A14 14 0 0 1 " + (x + 14) + " 44"} />
          <path className="sc-line ink" d={"M" + (x - 14) + " 44 A14 14 0 0 1 " + (x + 9.9) + " 34.1"} />
          <g className="sc-needle" style={{ transformOrigin: x + "px 44px" }}>
            <path className="sc-line red" d={"M" + x + " 44 L" + (x + 9) + " 35"} />
          </g>
          <circle className="sc-dot" cx={x} cy="44" r="2" />
          <text className="sc-note" x={x} y="60">p</text>
        </g>
      );
    }
    drawing = <>{dials}</>;
  }

  return (
    <svg className="hiw-scene" viewBox="0 0 160 64" aria-hidden="true">
      {drawing}
    </svg>
  );
}
