"use client";

// Big-O page: how long does each solver take as the pool grows?
// Chart: milliseconds per solve on a log scale for Greedy, Exact and the ILP.
// Side: the numbers at the biggest pool, and where Exact gave up.
// The numbers come from timing_table in kidney_swap/timing.py (via web/export_results.py).

import RESULTS from "@/lib/results";
import View from "@/components/View";
import LineChart from "@/components/LineChart";

const timing = RESULTS.timing;

export default function TimingPage() {
  return (
    <View id="view-timing" label="Big-O meets reality">
      {timing ? (
        <Timing />
      ) : (
        <p className="empty-note">
          No timing numbers yet. Run <code>uv run python web/export_results.py</code>
        </p>
      )}
    </View>
  );
}

// "0.4 ms", "136 ms", "12.3 s"
function msText(ms) {
  if (ms >= 1000) {
    return (ms / 1000).toFixed(1) + " s";
  }
  if (ms >= 10) {
    return Math.round(ms) + " ms";
  }
  return ms.toFixed(1) + " ms";
}

// Grid labels on the log scale: 0.01 ms, 1 ms, 100 ms, 10 s ...
function gridText(ms) {
  if (ms >= 1000) {
    return Math.round(ms / 1000) + " s";
  }
  if (ms >= 1) {
    return Math.round(ms) + " ms";
  }
  return ms + " ms";
}

function Timing() {
  const rows = timing.rows;

  // One list of points per solver. Exact only has points where it actually finished.
  const sizes = [];
  const greedyPoints = [];
  const exactPoints = [];
  const ilpPoints = [];
  let lastExactRow = null;
  for (const row of rows) {
    const families = Number(row.families);
    sizes.push(families);
    greedyPoints.push({ x: families, y: Number(row.greedy_ms) });
    ilpPoints.push({ x: families, y: Number(row.ilp_ms) });
    if (typeof row.exact_ms === "number") {
      exactPoints.push({ x: families, y: row.exact_ms });
      lastExactRow = row;
    }
  }

  const series = [
    { key: "exact", colour: "var(--red)", points: exactPoints },
    { key: "ilp", colour: "var(--ink)", points: ilpPoints },
    { key: "greedy", colour: "var(--ink-3)", dashed: true, points: greedyPoints }
  ];

  // A note where Exact's line stops, if it stopped before the biggest pool.
  const biggest = rows[rows.length - 1];
  const marks = [];
  if (lastExactRow !== null && lastExactRow !== biggest) {
    marks.push({ x: Number(lastExactRow.families), y: lastExactRow.exact_ms, label: "then too slow", colour: "var(--red)" });
  }

  let exactAtBiggest = "too slow";
  if (typeof biggest.exact_ms === "number") {
    exactAtBiggest = msText(biggest.exact_ms);
  } else if (biggest.exact_ms === "too deep") {
    exactAtBiggest = "too deep";
  }

  return (
    <>
      <div className="view-head">
        <div>
          <p className="micro" data-in="">
            Median of seeds {timing.seeds[0]}–{timing.seeds[timing.seeds.length - 1]} · p = {timing.p} · this computer
          </p>
          <h2 className="title reveal">Big-O meets reality</h2>
        </div>
      </div>

      <div className="sweep-grid">
        <div className="chart-panel glass" data-in="" style={{ "--i": 2 }}>
          <div className="panel-label">
            <span className="micro">Milliseconds per solve · log scale</span>
            <span className="micro">families in the pool →</span>
          </div>
          <LineChart
            series={series}
            xTicks={sizes}
            xText={(families) => String(families)}
            logY={true}
            yText={gridText}
            marks={marks}
            drawToken={1}
          />
          <div className="key-row">
            <span className="key"><i className="red"></i><span className="micro">Exact · take or skip each ring</span></span>
            <span className="key"><i></i><span className="micro">ILP · HiGHS</span></span>
            <span className="key"><i className="faint"></i><span className="micro">Greedy · sort + one pass</span></span>
          </div>
        </div>

        <aside className="panel glass" data-in="" style={{ "--i": 3 }}>
          <span className="micro">
            At {biggest.families} families · {Math.round(Number(biggest.rings))} rings
          </span>
          <div className="read-row">
            <i className="dash"></i>
            <span className="micro">Greedy</span>
            <b className="num">{msText(Number(biggest.greedy_ms))}</b>
          </div>
          <div className="read-row">
            <i></i>
            <span className="micro">ILP</span>
            <b className="num">{msText(Number(biggest.ilp_ms))}</b>
          </div>
          <div className="read-row">
            <i className="red"></i>
            <span className="micro">Exact</span>
            <b className="num">{exactAtBiggest}</b>
          </div>
          <hr className="hair" />
          {lastExactRow !== null ? (
            <p className="bench-note">
              Exact&apos;s biggest finished pool: {lastExactRow.families} families
              ({Math.round(Number(lastExactRow.rings))} rings) in {msText(lastExactRow.exact_ms)}. After one solve
              took over {timing.exact_time_limit_seconds} s, it was not tried on bigger pools.
            </p>
          ) : null}
          <p className="bench-note">
            Exact tries take-or-skip for every ring, and the number of rings grows like n³, so its work explodes.
            Greedy stays fast but is not always best. The ILP is always best and still fast at 100 families,
            which is why the real runs use it.
          </p>
        </aside>
      </div>
    </>
  );
}
