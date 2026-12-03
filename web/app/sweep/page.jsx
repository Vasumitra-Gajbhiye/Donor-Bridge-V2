"use client";

// Sweep page: the headline result from main.py (100 families x 20 pools, ILP) and the crossover p.

import { useRef, useState } from "react";
import RESULTS, { crossover, sweepRows } from "@/lib/results";
import { signed } from "@/lib/format";
import View from "@/components/View";
import SegmentedSwitch from "@/components/SegmentedSwitch";
import SpringNumber from "@/components/SpringNumber";
import DrawnPath from "@/components/DrawnPath";
import { useElementSize } from "@/components/hooks";

const THRESHOLD = Number(RESULTS.sweep.threshold);

// The lines on the chart for each mode.
const SERIES = {
  gain: [
    { key: "gain_by_expected", name: "3-way · by expected", colour: "var(--ink)", swatch: "" },
    { key: "gain_by_count", name: "3-way · by count", colour: "var(--red)", swatch: "red" }
  ],
  total: [
    { key: "three_by_expected", name: "3-way · by expected", colour: "var(--ink)", swatch: "" },
    { key: "three_by_count", name: "3-way · by count", colour: "var(--red)", swatch: "red" },
    { key: "two_way", name: "2-way only", colour: "var(--ink-3)", swatch: "dash", dashed: true }
  ]
};

const MODE_OPTIONS = [
  { value: "gain", label: "Gain %" },
  { value: "total", label: "Transplants" }
];

// A round step for the y axis that gives about six lines.
function niceStep(range) {
  const steps = [0.5, 1, 2, 5, 10, 20, 50];
  for (const step of steps) {
    if (range / step <= 6) {
      return step;
    }
  }
  return 100;
}

export default function SweepPage() {
  return (
    <View id="view-sweep" label="Sweep results">
      <Sweep />
    </View>
  );
}

function Sweep() {
  const [mode, setMode] = useState("gain");
  const [scrubIndex, setScrubIndex] = useState(2);
  // Goes up by one each time the lines should draw themselves in again.
  const [drawToken, setDrawToken] = useState(1);

  function chooseMode(newMode) {
    setMode(newMode);
    setDrawToken(drawToken + 1);
  }

  const row = sweepRows[scrubIndex];

  return (
    <>
      <div className="view-head">
        <div>
          <p className="micro" data-in="">{RESULTS.sweep.families} families × {RESULTS.sweep.pools} pools · ILP</p>
          <h2 className="title reveal">Where three-way stops paying</h2>
        </div>
        <div data-in="" style={{ "--i": 1 }}>
          <SegmentedSwitch id="sweep-mode" label="Chart" options={MODE_OPTIONS} value={mode} onChange={chooseMode} />
        </div>
      </div>

      <div className="sweep-grid">
        <div className="chart-panel glass" data-in="" style={{ "--i": 2 }}>
          <div className="panel-label">
            <span className="micro">{mode === "gain" ? "Gain over 2-way only" : "Expected transplants per pool"}</span>
            <span className="micro">p · chance a final test passes →</span>
          </div>
          <SweepChart mode={mode} scrubIndex={scrubIndex} onScrub={setScrubIndex} drawToken={drawToken} />
          <div className="p-chips">
            {sweepRows.map((chipRow, index) => (
              <button key={index} className={index === scrubIndex ? "p-chip on" : "p-chip"} onClick={() => setScrubIndex(index)}>
                <b className="num">{Number(chipRow.p).toFixed(1)}</b>
                <span className="micro num">{signed(Number(chipRow.gain_by_expected), 1)}%</span>
              </button>
            ))}
          </div>
        </div>

        <aside className="panel glass" data-in="" style={{ "--i": 3 }}>
          <span className="micro">Crossover · gain under 5%</span>
          {crossover === null ? (
            <div className="read-big num">—</div>
          ) : (
            <SpringNumber tag="div" className="read-big num" value={crossover} decimals={2} />
          )}
          <hr className="hair" />
          <div className="panel-label">
            <span className="micro">At p</span>
            <b className="num" style={{ font: "300 22px/1 var(--display)" }}>{Number(row.p).toFixed(1)}</b>
          </div>
          {/* key={mode}: a new mode makes fresh rows, so the numbers spring up from 0 again */}
          <div key={mode}>
            {SERIES[mode].map((one) => (
              <div className="read-row" key={one.key}>
                <i className={one.swatch}></i>
                <span className="micro">{one.name}</span>
                {mode === "gain" ? (
                  <SpringNumber className="num" value={Number(row[one.key])} decimals={1} format="percent" />
                ) : (
                  <SpringNumber className="num" value={Number(row[one.key])} decimals={2} />
                )}
              </div>
            ))}
          </div>
        </aside>
      </div>
    </>
  );
}

function SweepChart({ mode, scrubIndex, onScrub, drawToken }) {
  const figureRef = useRef(null);
  const size = useElementSize(figureRef);
  const W = size.width;
  const H = size.height;

  if (W === 0 || H === 0 || sweepRows.length === 0) {
    return <div className="fig" ref={figureRef}></div>;
  }

  const margin = { left: 44, right: 14, top: 14, bottom: 28 };
  const pMax = sweepRows[0].p;
  const pMin = sweepRows[sweepRows.length - 1].p;
  function xOf(p) {
    return margin.left + ((pMax - p) / (pMax - pMin)) * (W - margin.left - margin.right);
  }

  // How high and low the chart goes, rounded out to whole steps.
  const series = SERIES[mode];
  let low = Infinity;
  let high = -Infinity;
  for (const row of sweepRows) {
    for (const one of series) {
      low = Math.min(low, Number(row[one.key]));
      high = Math.max(high, Number(row[one.key]));
    }
  }
  if (mode === "gain") {
    low = Math.min(low, 0);
    high = Math.max(high, THRESHOLD);
  }
  const step = niceStep(high - low);
  low = Math.floor(low / step) * step;
  high = Math.ceil(high / step) * step;
  function yOf(value) {
    return margin.top + ((high - value) / (high - low)) * (H - margin.top - margin.bottom);
  }

  const gridLines = [];
  for (let tick = low; tick <= high + 1e-9; tick = tick + step) {
    const y = yOf(tick).toFixed(1);
    const isZero = Math.abs(tick) < 1e-9 && mode === "gain";
    const label = Math.round(tick * 10) / 10 + (mode === "gain" ? "%" : "");
    gridLines.push(
      <g key={"tick" + tick}>
        <line className={isZero ? "zero" : "axis"} x1={margin.left} x2={W - margin.right} y1={y} y2={y} />
        <text x={margin.left - 10} y={y} textAnchor="end" dominantBaseline="middle">{label}</text>
      </g>
    );
  }

  // Pick the row nearest the pointer.
  function scrubAt(event) {
    const box = event.currentTarget.ownerSVGElement.getBoundingClientRect();
    const x = event.clientX - box.left;
    let best = 0;
    for (let index = 0; index < sweepRows.length; index++) {
      if (Math.abs(xOf(sweepRows[index].p) - x) < Math.abs(xOf(sweepRows[best].p) - x)) {
        best = index;
      }
    }
    onScrub(best);
  }

  const scrubX = xOf(sweepRows[scrubIndex].p).toFixed(1);

  return (
    <div className="fig" ref={figureRef}>
      <svg viewBox={"0 0 " + W + " " + H}>
        {gridLines}
        {sweepRows.map((row) => (
          <text key={"p" + row.p} x={xOf(row.p).toFixed(1)} y={H - 6} textAnchor="middle">{Number(row.p).toFixed(1)}</text>
        ))}
        {mode === "gain" ? (
          <g>
            <line x1={margin.left} x2={W - margin.right} y1={yOf(THRESHOLD).toFixed(1)} y2={yOf(THRESHOLD).toFixed(1)} stroke="var(--ink-3)" strokeDasharray="2 4" />
            <text x={W - margin.right} y={yOf(THRESHOLD) - 8} textAnchor="end">5% bar</text>
          </g>
        ) : null}
        {crossover !== null ? (
          <g>
            <line x1={xOf(crossover).toFixed(1)} x2={xOf(crossover).toFixed(1)} y1={margin.top} y2={H - margin.bottom} stroke="var(--red)" strokeWidth="1" strokeDasharray="1 3" />
            <text x={xOf(crossover) + 8} y={margin.top + 4} style={{ fill: "var(--red)" }}>p {crossover.toFixed(2)}</text>
          </g>
        ) : null}
        <line x1={scrubX} x2={scrubX} y1={margin.top} y2={H - margin.bottom} stroke="var(--ink-2)" />
        {series.map((one) => {
          const parts = [];
          for (let index = 0; index < sweepRows.length; index++) {
            const command = index === 0 ? "M" : "L";
            parts.push(command + xOf(sweepRows[index].p).toFixed(1) + " " + yOf(Number(sweepRows[index][one.key])).toFixed(1));
          }
          return (
            <g key={one.key}>
              <DrawnPath d={parts.join(" ")} colour={one.colour} dashed={one.dashed === true} drawToken={drawToken} />
              {sweepRows.map((row, index) => (
                <rect
                  key={index}
                  x={(xOf(row.p) - 3.5).toFixed(1)}
                  y={(yOf(Number(row[one.key])) - 3.5).toFixed(1)}
                  width="7"
                  height="7"
                  style={{ fill: index === scrubIndex ? one.colour : "var(--bg)", stroke: one.colour }}
                />
              ))}
            </g>
          );
        })}
        {/* An invisible sheet over the chart that follows the pointer */}
        <rect x="0" y="0" width={W} height={H} fill="transparent" onPointerMove={scrubAt} onPointerDown={scrubAt} />
      </svg>
    </div>
  );
}
