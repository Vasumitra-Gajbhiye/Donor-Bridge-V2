"use client";

// Back-ups page: what if a 3-way ring can fall back to the 2-way swap hiding inside it?
// Chart: the 3-way gain at each p, without back-ups (the headline sweep) and with them.
// Side: the crossover p both ways, and the caveat that only the 3-way side gets a back-up.
// The numbers come from run_backup_sweep in kidney_swap/sweep.py (via web/export_results.py).

import RESULTS, { crossover, sweepRows } from "@/lib/results";
import { signed } from "@/lib/format";
import View from "@/components/View";
import LineChart from "@/components/LineChart";

const backup = RESULTS.backup;
const THRESHOLD = Number(RESULTS.sweep.threshold);

// "0.82", or "never" when the gain stays above the bar at every p.
function crossoverWords(value) {
  if (value === null || value === undefined) {
    return "never";
  }
  return Number(value).toFixed(2);
}

// Turn sweep rows into chart points for one column.
function pointsFrom(rows, key) {
  const points = [];
  for (const row of rows) {
    points.push({ x: Number(row.p), y: Number(row[key]) });
  }
  return points;
}

export default function BackupsPage() {
  return (
    <View id="view-backups" label="Back-ups">
      {backup ? (
        <Backups />
      ) : (
        <p className="empty-note">
          No back-up numbers yet. Run <code>uv run python web/export_results.py</code>
        </p>
      )}
    </View>
  );
}

function Backups() {
  const pTicks = [];
  for (const row of sweepRows) {
    pTicks.push(Number(row.p));
  }

  const series = [
    { key: "with_backup", colour: "var(--red)", points: pointsFrom(backup.rows, "gain_with_backup") },
    { key: "by_expected", colour: "var(--ink)", points: pointsFrom(sweepRows, "gain_by_expected") }
  ];
  const lowestRow = backup.rows[backup.rows.length - 1];

  return (
    <>
      <div className="view-head">
        <div>
          <p className="micro" data-in="">
            {backup.families} families × {backup.pools} pools · ILP · same pools as the sweep
          </p>
          <h2 className="title reveal">Back-ups inside 3-way rings</h2>
        </div>
      </div>

      <div className="sweep-grid">
        <div className="chart-panel glass" data-in="" style={{ "--i": 2 }}>
          <div className="panel-label">
            <span className="micro">Gain over 2-way only</span>
            <span className="micro">p · chance a final test passes →</span>
          </div>
          <LineChart
            series={series}
            xTicks={pTicks}
            xText={(p) => p.toFixed(1)}
            xReversed={true}
            yText={(value) => Math.round(value * 10) / 10 + "%"}
            bar={{ y: THRESHOLD, label: "5% bar" }}
            drawToken={1}
          />
          <div className="key-row">
            <span className="key"><i className="red"></i><span className="micro">3-way · with back-ups</span></span>
            <span className="key"><i></i><span className="micro">3-way · by expected (headline)</span></span>
          </div>
        </div>

        <aside className="panel glass" data-in="" style={{ "--i": 3 }}>
          <span className="micro">3-way worth it while p is above</span>
          <div className="read-row">
            <i></i>
            <span className="micro">No back-ups</span>
            <b className="num">{crossoverWords(crossover)}</b>
          </div>
          <div className="read-row">
            <i className="red"></i>
            <span className="micro">With back-ups</span>
            <b className="num">{crossoverWords(backup.crossover)}</b>
          </div>
          <div className="read-row">
            <i className="red"></i>
            <span className="micro">Gain at p {Number(lowestRow.p).toFixed(1)}</span>
            <b className="num">{signed(Number(lowestRow.gain_with_backup), 1)}%</b>
          </div>
          <hr className="hair" />
          <p className="bench-note">
            In the ring a → b → c, if b can also give back to a, then a and b can still swap when c&apos;s
            test fails. The UK programme counts these back-ups when it picks rings.
          </p>
          <p className="bench-note">
            Careful: only the 3-way side gets a second chance here, and each back-up test is treated as a
            fresh test. That flatters 3-way rings, so this is an extra column, not the headline.
          </p>
        </aside>
      </div>
    </>
  );
}
