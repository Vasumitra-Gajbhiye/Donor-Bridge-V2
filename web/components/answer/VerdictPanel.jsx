"use client";

// VerdictPanel.jsx: screen 1 of the answer page.
//
// One slider (p). Under it, two choices: "Swaps only" and "Allow rings".
// The one that wins at this p lights up. Rings win when they give at least 5% more
// transplants than swaps alone. A meter at the bottom shows that gain against the 5% bar.

import { useState } from "react";
import RESULTS, { gainAt, sweepRows } from "@/lib/results";
import SpringNumber from "@/components/SpringNumber";
import { sliderFill } from "@/components/hooks";

const THRESHOLD = Number(RESULTS.sweep.threshold);

// The meter runs from 0% to a little above the biggest gain (rounded up to an even number).
function meterTop() {
  let biggest = THRESHOLD;
  for (const row of sweepRows) {
    biggest = Math.max(biggest, Number(row.gain_by_expected));
  }
  return Math.ceil((biggest + 1) / 2) * 2;
}

export default function VerdictPanel() {
  const [p, setP] = useState(0.9);

  const gain = gainAt(p);
  const allowRings = gain >= THRESHOLD;
  const top = meterTop();

  // How far along the meter the gain and the 5% bar are, as a percentage of its width.
  const gainWidth = (Math.max(gain, 0) / top) * 100;
  const barLeft = (THRESHOLD / top) * 100;

  let swapClass = "choice";
  let ringClass = "choice red";
  if (allowRings) {
    ringClass = ringClass + " on";
  } else {
    swapClass = swapClass + " on";
  }

  return (
    <>
      <div className="risk-top">
        <span className="micro"><span className="var">p</span> · chance one test passes</span>
        <b className="num">{p.toFixed(2)}</b>
      </div>
      <input
        type="range" min="0.5" max="1" step="0.01" aria-label="p"
        value={p}
        style={sliderFill(p, 0.5, 1)}
        onChange={(event) => setP(Number(event.target.value))}
      />

      <div className="choice-row" aria-live="polite">
        <div className={swapClass}>
          <SwapIcon />
          <b>Swaps only</b>
        </div>
        <div className={ringClass}>
          <RingIcon />
          <b>Allow rings</b>
        </div>
      </div>

      <div className="meter">
        <div className="panel-label">
          <span className="micro">Extra transplants</span>
          <SpringNumber className="num" value={gain} decimals={1} format="percent" />
        </div>
        <div className={allowRings ? "meter-track pass" : "meter-track"}>
          <i style={{ width: gainWidth.toFixed(1) + "%" }}></i>
          <span className="meter-mark" style={{ left: barLeft.toFixed(1) + "%" }}></span>
        </div>
        <div className="meter-scale">
          <span className="micro">0%</span>
          <span className="micro meter-bar-label" style={{ left: barLeft.toFixed(1) + "%" }}>5% bar</span>
        </div>
      </div>
    </>
  );
}

// Two families (squares) passing kidneys both ways.
function SwapIcon() {
  return (
    <svg viewBox="0 0 120 60" aria-hidden="true">
      <path d="M30 22 Q60 2 90 22" />
      <path d="M90 38 Q60 58 30 38" />
      <rect x="10" y="20" width="20" height="20" />
      <rect x="90" y="20" width="20" height="20" />
    </svg>
  );
}

// Three families going round in a circle.
function RingIcon() {
  return (
    <svg viewBox="0 0 120 60" aria-hidden="true">
      <path d="M70 12 Q98 18 96 40" />
      <path d="M84 52 Q60 62 36 52" />
      <path d="M24 40 Q22 18 50 12" />
      <rect x="50" y="2" width="20" height="20" />
      <rect x="86" y="40" width="20" height="20" />
      <rect x="14" y="40" width="20" height="20" />
    </svg>
  );
}
