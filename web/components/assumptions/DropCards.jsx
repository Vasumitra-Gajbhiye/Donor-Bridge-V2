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
                  <AssumptionIcon kind={card.key} />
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

// A small line drawing for the front of each card.
function AssumptionIcon({ kind }) {
  let drawing = null;

  if (kind === "length") {
    // Three families in a ring, and a fourth one (faint, crossed out) that is not allowed in.
    drawing = (
      <>
        <path className="ink" d="M20 10 L36 38 L4 38 Z" />
        <rect className="box" x="16" y="6" width="8" height="8" />
        <rect className="box" x="32" y="34" width="8" height="8" />
        <rect className="box" x="0" y="34" width="8" height="8" />
        <rect className="faint" x="56" y="20" width="8" height="8" />
        <path className="red" d="M52 16 L68 32" />
      </>
    );
  }
  if (kind === "tissue") {
    // Five dots of exactly the same size: every patient is the same.
    const dots = [];
    for (let i = 0; i < 5; i++) {
      dots.push(<circle key={i} className="ink" cx={8 + i * 14} cy="24" r="5" />);
    }
    drawing = <>{dots}</>;
  }
  if (kind === "size") {
    // One ring of families of a fixed size.
    const boxes = [];
    for (let i = 0; i < 10; i++) {
      const angle = (i / 10) * Math.PI * 2;
      const x = 36 + Math.cos(angle) * 26 - 3;
      const y = 24 + Math.sin(angle) * 17 - 3;
      boxes.push(<rect key={i} className="box" x={x.toFixed(1)} y={y.toFixed(1)} width="6" height="6" />);
    }
    drawing = <>{boxes}</>;
  }
  if (kind === "backup") {
    // A ring with one broken arrow (red) and nothing to fall back on.
    drawing = (
      <>
        <path className="ink" d="M36 8 L60 40" />
        <path className="ink" d="M12 40 L36 8" />
        <path className="red" d="M60 40 L42 40 M30 40 L12 40" />
        <path className="red" d="M33 35 L39 45 M39 35 L33 45" />
      </>
    );
  }
  if (kind === "rounds") {
    // A calendar with one day ringed: we match only once.
    const days = [];
    for (let row = 0; row < 3; row++) {
      for (let column = 0; column < 5; column++) {
        let className = "faint";
        if (row === 1 && column === 2) {
          className = "red";
        }
        days.push(<rect key={row + "-" + column} className={className} x={10 + column * 11} y={12 + row * 10} width="7" height="6" />);
      }
    }
    drawing = (
      <>
        <path className="ink" d="M6 6 L66 6" />
        {days}
      </>
    );
  }
  if (kind === "bar") {
    // Two bars and a red dashed line they must clear.
    drawing = (
      <>
        <rect className="ink" x="14" y="22" width="14" height="22" />
        <rect className="ink" x="42" y="10" width="14" height="34" />
        <path className="red dashed" d="M4 18 L68 18" />
      </>
    );
  }
  if (kind === "fair") {
    // A row of people of the same height.
    const people = [];
    for (let i = 0; i < 4; i++) {
      const x = 12 + i * 16;
      people.push(
        <g key={i}>
          <circle className="ink" cx={x} cy="14" r="4" />
          <path className="ink" d={"M" + (x - 5) + " 40 L" + (x - 5) + " 24 L" + (x + 5) + " 24 L" + (x + 5) + " 40"} />
        </g>
      );
    }
    drawing = <>{people}</>;
  }
  if (kind === "same") {
    // Three test boxes, each marked with the same p.
    const tests = [];
    for (let i = 0; i < 3; i++) {
      tests.push(
        <g key={i}>
          <rect className="ink" x={6 + i * 22} y="14" width="16" height="18" />
          <text x={14 + i * 22} y="27">p</text>
        </g>
      );
    }
    drawing = <>{tests}</>;
  }

  return (
    <svg className="hiw-icon" viewBox="0 0 72 48" aria-hidden="true">
      {drawing}
    </svg>
  );
}
