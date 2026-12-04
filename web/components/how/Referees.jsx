"use client";

// Referees.jsx: two independent checks that our numbers are right (from data/results.json).
//
//   1. Exact and the ILP solve the same small pools. One square per pool: it fills in when
//      the two found plans of the same value (it would turn red if they disagreed).
//   2. We "ran" a thousand pretend nights before surgery, failing each test at random, and
//      compared the average with our k × p^k formula. Two bars per p: formula and simulated.

import RESULTS from "@/lib/results";

const comparison = RESULTS.comparison;
const night = RESULTS.night_before;

let agreeingPools = 0;
for (const pool of comparison.pools) {
  if (pool.agree) {
    agreeingPools = agreeingPools + 1;
  }
}

// The biggest number of transplants in the night rows, so the longest bar fills the width.
let mostTransplants = 0;
for (const row of night.rows) {
  mostTransplants = Math.max(mostTransplants, row.formula, row.simulated);
}

// "1.0 and 0.7"
const pText = comparison.p_values.map((p) => Number(p).toFixed(1)).join(" and ");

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
            <i key={pool.seed} className={pool.agree ? "agree" : "differ"} style={{ "--o": index }}></i>
          ))}
        </div>
        <span className="micro">{comparison.families}-family pools · p = {pText}</span>
      </div>

      <div className="hiw-ref">
        <div className="panel-label">
          <span className="micro on">Pretend nights = formula</span>
          <b className="num hiw-ref-big">±{night.biggest_gap.toFixed(2)}</b>
        </div>
        <div className="hiw-night-rows">
          {night.rows.map((row, index) => (
            <div className="hiw-night-row" key={row.p} style={{ "--o": index }}>
              <span className="micro num">p {Number(row.p).toFixed(1)}</span>
              <span className="hiw-twin">
                <i className="formula" style={{ "--w": (row.formula / mostTransplants) * 100 + "%" }}></i>
                <i className="simulated" style={{ "--w": (row.simulated / mostTransplants) * 100 + "%" }}></i>
              </span>
            </div>
          ))}
        </div>
        <span className="micro">
          <span className="hiw-key-inline"><i className="outline"></i>Formula</span>
          <span className="hiw-key-inline"><i className="red"></i>{night.nights.toLocaleString("en-IN")} nights</span>
        </span>
      </div>
    </div>
  );
}
