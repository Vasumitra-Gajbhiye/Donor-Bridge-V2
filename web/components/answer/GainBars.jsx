"use client";

// GainBars.jsx: screen 3 of the answer page.
//
// One bar for each p the program tested (1.0 down to 0.5): how many more transplants
// 3-way rings give than 2-way swaps alone. Bars that clear the dashed 5% bar are bright;
// the rest are dim. The red dotted line is the crossover p, where the gain drops under 5%.
// The bars grow up from the floor each time the screen scrolls into view (see globals.css).

import { useRef } from "react";
import RESULTS, { crossover, sweepRows } from "@/lib/results";
import { signed } from "@/lib/format";
import { useElementSize } from "@/components/hooks";

const THRESHOLD = Number(RESULTS.sweep.threshold);

export default function GainBars() {
  const figureRef = useRef(null);
  const size = useElementSize(figureRef);
  const W = size.width;
  const H = size.height;

  if (W === 0 || H === 0 || sweepRows.length === 0) {
    return <div className="fig story-fig answer-bars-fig" ref={figureRef}></div>;
  }

  const margin = { left: 44, right: 12, top: 30, bottom: 34 };
  const pMax = Number(sweepRows[0].p);
  const pMin = Number(sweepRows[sweepRows.length - 1].p);

  // The tested p values are evenly spaced, so each bar gets a slot of the same width.
  const slotWidth = (W - margin.left - margin.right) / sweepRows.length;
  const barWidth = Math.min(slotWidth * 0.56, 64);

  // The middle of the slot for p (works for p between tested values too, like the crossover).
  function xOf(p) {
    const stepsFromTop = ((pMax - p) / (pMax - pMin)) * (sweepRows.length - 1);
    return margin.left + slotWidth * (stepsFromTop + 0.5);
  }

  // The chart goes from 0% up to the biggest gain, rounded up to the next 5.
  let high = THRESHOLD;
  for (const row of sweepRows) {
    high = Math.max(high, Number(row.gain_by_expected));
  }
  high = Math.ceil(high / 5) * 5;
  function yOf(value) {
    return margin.top + ((high - value) / high) * (H - margin.top - margin.bottom);
  }

  const floorY = yOf(0);

  // Grid lines every 5% (the 5% one is the bar, drawn dashed further down).
  const gridLines = [];
  for (let tick = 0; tick <= high; tick += 5) {
    const y = yOf(tick).toFixed(1);
    gridLines.push(
      <g key={tick}>
        <line className={tick === 0 ? "zero" : "axis"} x1={margin.left} x2={W - margin.right} y1={y} y2={y} />
        <text x={margin.left - 10} y={y} textAnchor="end" dominantBaseline="middle">{tick}%</text>
      </g>
    );
  }

  const bars = [];
  for (let index = 0; index < sweepRows.length; index++) {
    const row = sweepRows[index];
    const gain = Number(row.gain_by_expected);
    const x = xOf(Number(row.p));
    // A bar of 0% still gets a thin sliver, so you can see it is there.
    const top = Math.min(yOf(Math.max(gain, 0)), floorY - 2);
    let barClass = "gain-bar";
    if (gain >= THRESHOLD) {
      barClass = barClass + " pass";
    }
    bars.push(
      <g key={row.p} style={{ "--i": index }}>
        <rect className={barClass} x={(x - barWidth / 2).toFixed(1)} y={top.toFixed(1)} width={barWidth.toFixed(1)} height={(floorY - top).toFixed(1)} />
        <text className={gain >= THRESHOLD ? "bar-val pass" : "bar-val"} x={x.toFixed(1)} y={(top - 10).toFixed(1)} textAnchor="middle">
          {signed(gain, 1)}%
        </text>
        <text x={x.toFixed(1)} y={H - 8} textAnchor="middle">{Number(row.p).toFixed(1)}</text>
      </g>
    );
  }

  const barY = yOf(THRESHOLD).toFixed(1);

  return (
    <div className="fig story-fig answer-bars-fig" ref={figureRef}>
      <svg viewBox={"0 0 " + W + " " + H} role="img" aria-label="Gain from 3-way rings at each p">
        {gridLines}
        {bars}
        <line x1={margin.left} x2={W - margin.right} y1={barY} y2={barY} stroke="var(--ink-2)" strokeDasharray="3 5" />
        <text x={W - margin.right} y={yOf(THRESHOLD) - 8} textAnchor="end" style={{ fill: "var(--ink-2)" }}>5% bar</text>
        {crossover !== null ? (
          <g>
            <line x1={xOf(crossover).toFixed(1)} x2={xOf(crossover).toFixed(1)} y1={margin.top - 18} y2={floorY} stroke="var(--red)" strokeDasharray="1 4" strokeWidth="1.4" />
            <text x={xOf(crossover) + 8} y={margin.top - 10} style={{ fill: "var(--red)" }}>p {crossover.toFixed(2)}</text>
          </g>
        ) : null}
      </svg>
    </div>
  );
}
