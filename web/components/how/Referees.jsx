"use client";

// Referees.jsx: two independent checks that our numbers are right (from data/results.json).
//
//   1. Exact and the ILP solve the same small pools. One square per pool, made of two halves:
//      Exact's half slides in from the left, the ILP's from the right, and they lock together
//      when the two found plans of the same value (the square would turn red if they disagreed).
//   2. We "ran" a thousand pretend nights before surgery, failing each test at random, and
//      compared the average with our k × p^k formula. The line is the formula; each red
//      square (the simulated average) drops in and lands on it.

import RESULTS from "@/lib/results";

const comparison = RESULTS.comparison;
const night = RESULTS.night_before;

let agreeingPools = 0;
for (const pool of comparison.pools) {
  if (pool.agree) {
    agreeingPools = agreeingPools + 1;
  }
}

// The nights chart (260 wide, 224 tall): p runs left to right, transplants bottom to top.
const CHART_LEFT = 30;
const CHART_RIGHT = 248;
const CHART_TOP = 14;
const CHART_BOTTOM = 196;

// The biggest number of transplants in the night rows, so the top of the chart fits it.
let mostTransplants = 0;
let lowestP = 1;
let highestP = 0;
for (const row of night.rows) {
  mostTransplants = Math.max(mostTransplants, row.formula, row.simulated);
  lowestP = Math.min(lowestP, Number(row.p));
  highestP = Math.max(highestP, Number(row.p));
}

function xOfP(p) {
  return CHART_LEFT + ((Number(p) - lowestP) / (highestP - lowestP)) * (CHART_RIGHT - CHART_LEFT);
}

function yOfTransplants(transplants) {
  return CHART_BOTTOM - (transplants / mostTransplants) * (CHART_BOTTOM - CHART_TOP);
}

// The formula line, through every row from the lowest p to the highest.
const rowsByP = night.rows.slice().sort((a, b) => Number(a.p) - Number(b.p));
let formulaLine = "";
for (let index = 0; index < rowsByP.length; index++) {
  const row = rowsByP[index];
  let letter = " L";
  if (index === 0) {
    letter = "M";
  }
  formulaLine = formulaLine + letter + xOfP(row.p).toFixed(1) + " " + yOfTransplants(row.formula).toFixed(1);
}

// "1.0 and 0.7"
const pText = comparison.p_values.map((p) => Number(p).toFixed(1)).join(" and ");

function NightsChart() {
  const points = [];
  for (let index = 0; index < rowsByP.length; index++) {
    const row = rowsByP[index];
    const x = xOfP(row.p);
    const formulaY = yOfTransplants(row.formula);
    const simulatedY = yOfTransplants(row.simulated);
    points.push(
      <g key={row.p}>
        <line className="n-drop" x1={x} y1={CHART_TOP - 6} x2={x} y2={simulatedY} style={{ "--o": index }} />
        <rect className="n-formula" x={x - 5} y={formulaY - 5} width="10" height="10" />
        <g className="n-sim" style={{ "--o": index }}>
          <rect x={x - 3} y={simulatedY - 3} width="6" height="6" />
        </g>
        <text className="n-value" x={x} y={formulaY - 11}>{row.simulated.toFixed(1)}</text>
        <text className="n-p" x={x} y={CHART_BOTTOM + 18}>{Number(row.p).toFixed(1)}</text>
      </g>
    );
  }
  return (
    <svg className="hiw-nights" viewBox="0 0 260 224" role="img" aria-label={"Simulated nights land on the formula at every p, at most " + night.biggest_gap.toFixed(2) + " apart"}>
      <line className="n-axis" x1={CHART_LEFT - 12} y1={CHART_BOTTOM} x2={CHART_RIGHT + 8} y2={CHART_BOTTOM} />
      <text className="n-p left" x={CHART_LEFT - 14} y={CHART_BOTTOM + 18}>p</text>
      <path className="n-line" d={formulaLine} pathLength="100" />
      {points}
    </svg>
  );
}

export default function Referees() {
  return (
    <div className="hiw-referees">
      <div className="hiw-ref">
        <div className="panel-label">
          <span className="micro on">Exact = ILP</span>
          <b className="num hiw-ref-big">{agreeingPools}/{comparison.pools.length}</b>
        </div>
        <div className="hiw-pool-grid" role="img" aria-label={agreeingPools + " of " + comparison.pools.length + " pools agree"}>
          {comparison.pools.map((pool, index) => (
            <i key={pool.seed} className={pool.agree ? "agree" : "differ"} style={{ "--o": index }} title={"Pool " + pool.seed + ": " + pool.rings + " rings"}></i>
          ))}
        </div>
        <span className="micro">
          <span className="hiw-key-inline"><i className="half-left"></i>Exact</span>
          <span className="hiw-key-inline"><i className="half-right"></i>ILP</span>
        </span>
        <span className="micro">{comparison.families}-family pools · p = {pText}</span>
      </div>

      <div className="hiw-ref">
        <div className="panel-label">
          <span className="micro on">Pretend nights = formula</span>
          <b className="num hiw-ref-big">±{night.biggest_gap.toFixed(2)}</b>
        </div>
        <NightsChart />
        <span className="micro">
          <span className="hiw-key-inline"><i className="outline"></i>Formula</span>
          <span className="hiw-key-inline"><i className="red-box"></i>{night.nights.toLocaleString("en-IN")} nights</span>
        </span>
      </div>
    </div>
  );
}
