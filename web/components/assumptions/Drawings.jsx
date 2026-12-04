"use client";

// Drawings.jsx: the pictures on the Assumptions page.
//
//   BloodMixPanel        bars of the blood-group mix, with a switch between India and the USA
//   BloodRulesDrawing    who can give blood-wise: O gives to all, AB takes from all
//   RingChanceDrawing    the chance a whole swap (p x p) or ring (p x p x p) goes ahead
//   OneRingDrawing       one family can be in a swap or a ring, never both
//   SensitisationPanel   our one tissue number against the three real sensitisation groups
//   GainBarPanel         the sweep's gain from 3-way rings at each p, against our 5% bar
//
// The numbers here are the same constants as kidney_swap/pool.py. GainBarPanel reads
// data/results.json, so it matches the Sweep page.

import { useState } from "react";
import SegmentedSwitch from "@/components/SegmentedSwitch";
import RESULTS from "@/lib/results";

// kidney_swap/pool.py: INDIA_BLOOD_MIX and US_BLOOD_MIX, in %.
const BLOOD_MIXES = {
  india: { O: 37.12, A: 22.88, B: 32.26, AB: 7.74 },
  us: { O: 48.14, A: 33.73, B: 14.28, AB: 3.85 }
};

const MIX_OPTIONS = [
  { value: "india", label: "India" },
  { value: "us", label: "USA" }
];

const MIX_NOTES = {
  india: "Agrawal et al. 2014, 10,000 Indian donors. Used in every main pool.",
  us: "Saidman et al. 2006. Used only on the Realistic page, to check against the paper."
};

export function BloodMixPanel() {
  const [mix, setMix] = useState("india");
  const groups = ["O", "A", "B", "AB"];

  return (
    <div className="panel glass">
      <div className="panel-label">
        <span className="micro">Blood-group mix</span>
        <SegmentedSwitch id="assumptions-mix" label="Blood-group mix" options={MIX_OPTIONS} value={mix} onChange={setMix} />
      </div>
      {groups.map((group) => {
        const share = BLOOD_MIXES[mix][group];
        return (
          <div className="as-bar-row" key={group}>
            <span className="as-bar-name">{group}</span>
            <div className="as-bar-track">
              {/* The bar is drawn against 50%, so the biggest group nearly fills the track. */}
              <div className="as-bar-fill" style={{ width: (share / 50) * 100 + "%" }}></div>
            </div>
            <b className="num">{share.toFixed(1)}%</b>
          </div>
        );
      })}
      <p className="bench-note">{MIX_NOTES[mix]}</p>
    </div>
  );
}

// One blood group, drawn as a square with its letters in the middle.
function BloodBox({ x, y, text }) {
  return (
    <g>
      <rect className="node" x={x - 34} y={y - 34} width="68" height="68" />
      <text className="letter as-letter" x={x} y={y}>{text}</text>
    </g>
  );
}

// A straight arrow from (x1, y1) to (x2, y2) with a small head at the end.
function StraightArrow({ x1, y1, x2, y2 }) {
  const length = Math.hypot(x2 - x1, y2 - y1);
  const ux = (x2 - x1) / length;
  const uy = (y2 - y1) / length;
  const size = 9;
  const head =
    "M" + x2 + " " + y2 +
    " L" + (x2 - ux * size * 1.5 - uy * size * 0.7) + " " + (y2 - uy * size * 1.5 + ux * size * 0.7) +
    " L" + (x2 - ux * size * 1.5 + uy * size * 0.7) + " " + (y2 - uy * size * 1.5 - ux * size * 0.7) + "Z";
  return (
    <g>
      <line className="arrow" x1={x1} y1={y1} x2={x2} y2={y2} />
      <path className="head" d={head} />
    </g>
  );
}

export function BloodRulesDrawing() {
  return (
    <svg className="story-svg as-svg" viewBox="0 0 420 360" role="img" aria-label="O gives to everyone, A and B give to themselves and AB, AB gives only to AB">
      <BloodBox x={210} y={50} text="O" />
      <BloodBox x={70} y={180} text="A" />
      <BloodBox x={350} y={180} text="B" />
      <BloodBox x={210} y={310} text="AB" />
      <StraightArrow x1={176} y1={72} x2={100} y2={146} />
      <StraightArrow x1={244} y1={72} x2={320} y2={146} />
      <StraightArrow x1={100} y1={214} x2={176} y2={288} />
      <StraightArrow x1={320} y1={214} x2={244} y2={288} />
      <StraightArrow x1={210} y1={86} x2={210} y2={272} />
    </svg>
  );
}

// kidney_swap/main.py: P_VALUES.
const P_VALUES = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5];

export function RingChanceDrawing() {
  const chartBottom = 200;
  const chartHeight = 170;
  const groupWidth = 62;

  const bars = [];
  for (let i = 0; i < P_VALUES.length; i++) {
    const p = P_VALUES[i];
    const left = 30 + i * groupWidth;
    const swapHeight = p * p * chartHeight;
    const ringHeight = p * p * p * chartHeight;
    bars.push(
      <g key={p}>
        <rect className="as-swap-bar" x={left} y={chartBottom - swapHeight} width="20" height={swapHeight} />
        <rect className="as-ring-bar" x={left + 24} y={chartBottom - ringHeight} width="20" height={ringHeight} />
        <text className="label" x={left + 22} y={chartBottom + 24}>{p.toFixed(1)}</text>
      </g>
    );
  }

  return (
    <div className="panel glass">
      <span className="micro">Chance the whole swap or ring goes ahead</span>
      <svg className="story-svg as-svg" viewBox="0 0 400 236" role="img" aria-label="As p falls, a ring's chance of going ahead falls faster than a swap's">
        <line className="dash" x1="20" y1={chartBottom} x2="400" y2={chartBottom} />
        {bars}
      </svg>
      <div className="read-row">
        <i></i>
        <span className="micro on">2-way swap · p × p</span>
        <span></span>
      </div>
      <div className="read-row">
        <i className="red"></i>
        <span className="micro on">3-way ring · p × p × p</span>
        <span></span>
      </div>
    </div>
  );
}

// A small family square with its number.
function FamilyDot({ x, y, number, red }) {
  return (
    <g>
      <rect className={red ? "node as-shared" : "node"} x={x - 22} y={y - 22} width="44" height="44" />
      <text className="as-number" x={x} y={y}>{number}</text>
    </g>
  );
}

export function OneRingDrawing() {
  return (
    <svg className="story-svg as-svg" viewBox="0 0 460 250" role="img" aria-label="Family 1 can be in the swap or the ring, but not both">
      {/* Left: the 2-way swap 1 and 2 */}
      <text className="label" x="100" y="24">SWAP</text>
      <StraightArrow x1={52} y1={112} x2={148} y2={112} />
      <StraightArrow x1={148} y1={148} x2={52} y2={148} />
      <FamilyDot x={30} y={130} number="1" red={true} />
      <FamilyDot x={170} y={130} number="2" red={false} />

      {/* Middle: the word OR */}
      <text className="label as-or" x="230" y="136">OR</text>

      {/* Right: the 3-way ring 1, 2, 3 */}
      <text className="label" x="370" y="24">RING</text>
      <StraightArrow x1={322} y1={86} x2={418} y2={86} />
      <StraightArrow x1={430} y1={106} x2={386} y2={200} />
      <StraightArrow x1={354} y1={200} x2={310} y2={106} />
      <FamilyDot x={300} y={86} number="1" red={true} />
      <FamilyDot x={440} y={86} number="2" red={false} />
      <FamilyDot x={370} y={220} number="3" red={false} />
    </svg>
  );
}

// kidney_swap/pool.py: PRA_BANDS. Share of patients (%) and the chance a crossmatch fails (%).
const SENSITISATION_GROUPS = [
  { name: "Low", share: 70.19, fails: 5 },
  { name: "Medium", share: 20.0, fails: 45 },
  { name: "High", share: 9.81, fails: 90 }
];

export function SensitisationPanel() {
  return (
    <div className="panel glass">
      <span className="micro">Chance a random donor&apos;s tissue test fails</span>

      <span className="micro on">Our main pools · every patient the same</span>
      <div className="as-stack">
        <div className="as-stack-part" style={{ width: "100%" }}>
          <b className="num">11%</b>
        </div>
      </div>

      <span className="micro on">Real patients (US data) · three groups</span>
      <div className="as-stack">
        {SENSITISATION_GROUPS.map((group, index) => (
          <div
            className={"as-stack-part as-level-" + index}
            key={group.name}
            style={{ width: group.share + "%" }}
            title={group.name + ": " + Math.round(group.share) + "% of patients"}
          >
            <b className="num">{group.fails}%</b>
          </div>
        ))}
      </div>
      <div className="as-stack-key">
        {SENSITISATION_GROUPS.map((group) => (
          <span className="micro" key={group.name} style={{ width: group.share + "%" }}>
            {group.name} · {Math.round(group.share)}%
          </span>
        ))}
      </div>
      <p className="bench-note">
        Width is the share of patients; the number is how often their tissue test fails. Nobody has published
        these numbers for India.
      </p>
    </div>
  );
}

export function GainBarPanel() {
  const rows = RESULTS.sweep.rows;
  const threshold = Number(RESULTS.sweep.threshold);

  // Find the biggest gain, so the tallest bar fills the chart.
  let biggestGain = threshold;
  for (const row of rows) {
    if (Number(row.gain_by_expected) > biggestGain) {
      biggestGain = Number(row.gain_by_expected);
    }
  }

  const chartBottom = 190;
  const chartHeight = 150;
  const barWidth = 36;
  const gap = 26;
  const thresholdY = chartBottom - (threshold / biggestGain) * chartHeight;

  const bars = [];
  for (let i = 0; i < rows.length; i++) {
    const gain = Number(rows[i].gain_by_expected);
    const height = (Math.max(gain, 0) / biggestGain) * chartHeight;
    const left = 30 + i * (barWidth + gap);
    // A bar at or above the bar is red: 3-way rings are worth it there.
    const className = gain >= threshold ? "as-ring-bar" : "as-swap-bar";
    bars.push(
      <g key={rows[i].p}>
        <rect className={className} x={left} y={chartBottom - height} width={barWidth} height={height} />
        <text className="as-bar-value" x={left + barWidth / 2} y={chartBottom - height - 8}>
          {gain.toFixed(1)}%
        </text>
        <text className="label" x={left + barWidth / 2} y={chartBottom + 24}>{Number(rows[i].p).toFixed(1)}</text>
      </g>
    );
  }

  return (
    <div className="panel glass">
      <span className="micro">Extra transplants from 3-way rings, by <span className="var">p</span></span>
      <svg className="story-svg as-svg" viewBox="0 0 420 226" role="img" aria-label="Gain from 3-way rings at each p, with the 5% bar">
        <line className="dash" x1="20" y1={chartBottom} x2="420" y2={chartBottom} />
        {/* The 5% line goes first, so the bars and their numbers sit on top of it. */}
        <line className="as-bar-line" x1="20" y1={thresholdY} x2="420" y2={thresholdY} />
        {bars}
      </svg>
      <p className="bench-note">
        Dashed line: our {threshold}% bar. Move it and the answer moves with it.
      </p>
    </div>
  );
}
