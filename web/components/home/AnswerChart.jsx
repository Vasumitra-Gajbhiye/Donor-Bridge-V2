"use client";

// AnswerChart.jsx: step 4 on the home page. Gain over 2-way only, by count (red) and by
// expected (white), straight from the exported sweep.

import { useRef } from "react";
import { crossover, sweepRows } from "@/lib/results";
import DrawnPath from "@/components/DrawnPath";
import { useElementSize } from "@/components/hooks";

const LINES = [
  { key: "gain_by_expected", colour: "var(--ink)" },
  { key: "gain_by_count", colour: "var(--red)" }
];

// drawToken: goes up each time the step scrolls into view, so the lines draw in again.
export default function AnswerChart({ drawToken }) {
  const figureRef = useRef(null);
  const size = useElementSize(figureRef);
  const W = size.width;
  const H = size.height;

  if (W === 0 || H === 0 || sweepRows.length === 0) {
    return <div className="fig story-fig" id="answer-fig" ref={figureRef}></div>;
  }

  const margin = { left: 52, right: 16, top: 18, bottom: 34 };
  const pMax = Number(sweepRows[0].p);
  const pMin = Number(sweepRows[sweepRows.length - 1].p);
  let low = 0;
  let high = 5;
  for (const row of sweepRows) {
    low = Math.min(low, row.gain_by_count, row.gain_by_expected);
    high = Math.max(high, row.gain_by_count, row.gain_by_expected);
  }
  low = Math.floor(low / 10) * 10;
  high = Math.ceil(high / 10) * 10;
  function xOf(p) {
    return margin.left + ((pMax - p) / (pMax - pMin)) * (W - margin.left - margin.right);
  }
  function yOf(value) {
    return margin.top + ((high - value) / (high - low)) * (H - margin.top - margin.bottom);
  }

  const gridLines = [];
  for (let tick = low; tick <= high; tick += 10) {
    const y = yOf(tick).toFixed(1);
    gridLines.push(
      <g key={tick}>
        <line className={tick === 0 ? "zero" : "axis"} x1={margin.left} x2={W - margin.right} y1={y} y2={y} />
        <text x={margin.left - 12} y={y} textAnchor="end" dominantBaseline="middle">{tick}%</text>
      </g>
    );
  }

  return (
    <div className="fig story-fig" id="answer-fig" ref={figureRef}>
      <svg viewBox={"0 0 " + W + " " + H}>
        {gridLines}
        {sweepRows.map((row) => (
          <text key={"p" + row.p} x={xOf(row.p).toFixed(1)} y={H - 8} textAnchor="middle">{Number(row.p).toFixed(1)}</text>
        ))}
        <line x1={margin.left} x2={W - margin.right} y1={yOf(5).toFixed(1)} y2={yOf(5).toFixed(1)} stroke="var(--ink-3)" strokeDasharray="2 5" />
        {crossover !== null ? (
          <g>
            <line x1={xOf(crossover).toFixed(1)} x2={xOf(crossover).toFixed(1)} y1={margin.top} y2={H - margin.bottom} stroke="var(--red)" strokeDasharray="1 4" />
            <text x={xOf(crossover) + 10} y={margin.top + 6} style={{ fill: "var(--red)" }}>p {crossover.toFixed(2)}</text>
          </g>
        ) : null}
        {LINES.map((line) => {
          const parts = [];
          for (let index = 0; index < sweepRows.length; index++) {
            const command = index === 0 ? "M" : "L";
            parts.push(command + xOf(sweepRows[index].p).toFixed(1) + " " + yOf(sweepRows[index][line.key]).toFixed(1));
          }
          return (
            <g key={line.key}>
              <DrawnPath d={parts.join(" ")} colour={line.colour} width={2.4} drawToken={drawToken} />
              {sweepRows.map((row, index) => (
                <rect
                  key={index}
                  x={(xOf(row.p) - 4.5).toFixed(1)}
                  y={(yOf(row[line.key]) - 4.5).toFixed(1)}
                  width="9"
                  height="9"
                  style={{ fill: "var(--bg)", stroke: line.colour, strokeWidth: 1.6 }}
                />
              ))}
            </g>
          );
        })}
      </svg>
    </div>
  );
}
