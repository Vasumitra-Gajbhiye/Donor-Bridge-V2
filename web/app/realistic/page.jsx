"use client";

// Realistic page: are our pools realistic, and does the answer change if they are?
// Left: p* in our simple pools (make_pool) next to p* in realistic pools (make_realistic_pool).
// Middle: our realistic pools against a published study, Saidman et al. (2006), Table 6.
// Right: the 3-way gain at each p, simple pools vs realistic pools.
// The numbers come from saidman_benchmark in kidney_swap/compare_solvers.py and
// realistic_sweep in kidney_swap/main.py (via web/export_results.py).

import RESULTS from "@/lib/results";
import View from "@/components/View";
import SpringNumber from "@/components/SpringNumber";

const realistic = RESULTS.realistic;

// "0.74", or a dash when 3-way never drops under the bar.
function pText(value) {
  if (value === null || value === undefined) {
    return "—";
  }
  return Number(value).toFixed(2);
}

// How far apart two numbers are, as a percent of the second one.
function percentOff(ours, paper) {
  return (100 * Math.abs(ours - paper)) / paper;
}

export default function RealisticPage() {
  return (
    <View id="view-realistic" label="Realistic pools">
      {realistic ? (
        <Realistic />
      ) : (
        <p className="empty-note">
          No realistic-pool numbers yet. Run <code>uv run python web/export_results.py</code>
        </p>
      )}
    </View>
  );
}

function Realistic() {
  const simpleRows = RESULTS.sweep.rows;
  const realisticRows = realistic.rows;

  // The biggest gain on the right-hand bars, so every bar is drawn against the same scale.
  let biggestGain = 1;
  for (const row of simpleRows.concat(realisticRows)) {
    if (Number(row.gain_by_expected) > biggestGain) {
      biggestGain = Number(row.gain_by_expected);
    }
  }

  // The rows the paper also reports (US blood mix), for the "within x%" line.
  let worstOff = 0;
  for (const row of realistic.benchmark) {
    if (row.paper_two_way !== undefined) {
      worstOff = Math.max(worstOff, percentOff(row.two_way, row.paper_two_way));
      worstOff = Math.max(worstOff, percentOff(row.three_way, row.paper_three_way));
    }
  }

  return (
    <>
      <div className="view-head">
        <div>
          <p className="micro" data-in="">
            Saidman et al. (2006) · {realistic.benchmark_pools} pools per row · p = 1.0
          </p>
          <h2 className="title reveal">Realistic pools</h2>
        </div>
      </div>

      <div className="proof-grid">
        <aside className="panel glass" data-in="" style={{ "--i": 2 }}>
          <span className="micro">3-way worth it while p is above</span>
          <div className="read-row">
            <i className="dash"></i>
            <span className="micro">Simple pools</span>
            <b className="num">{pText(RESULTS.sweep.crossover)}</b>
          </div>
          <div className="read-row">
            <i className="red"></i>
            <span className="micro">Realistic pools</span>
            <SpringNumber className="num" value={Number(realistic.crossover)} decimals={2} />
          </div>
          <hr className="hair" />
          <p className="bench-note">
            Simple pools give every patient the same 11% chance of a failed crossmatch. Real pools have
            some highly sensitised patients who fail with 90% of donors. 3-way rings help exactly those
            patients, so they stay worth it down to a lower p.
          </p>
          <span className="micro">
            {realistic.families} families × {realistic.pools} pools · {realistic.blood_mix} blood mix
          </span>
        </aside>

        <div className="panel glass" data-in="" style={{ "--i": 3 }}>
          <div className="panel-label">
            <span className="micro on">Ours vs the paper · transplants per pool</span>
            <span className="micro">within {worstOff.toFixed(1)}%</span>
          </div>
          <div className="bench-wrap">
          <table className="bench-table num">
            <thead>
              <tr>
                <th className="micro">Pool</th>
                <th className="micro">2-way</th>
                <th className="micro">Paper</th>
                <th className="micro">2+3-way</th>
                <th className="micro">Paper</th>
                <th className="micro">Gain</th>
              </tr>
            </thead>
            <tbody>
              {realistic.benchmark.map((row) => (
                <tr key={row.blood_mix + row.n_families}>
                  <td className="micro on">
                    {row.blood_mix} · {row.n_families}
                  </td>
                  <td>{Number(row.two_way).toFixed(2)}</td>
                  <td className="paper">{row.paper_two_way === undefined ? "—" : Number(row.paper_two_way).toFixed(2)}</td>
                  <td>{Number(row.three_way).toFixed(2)}</td>
                  <td className="paper">{row.paper_three_way === undefined ? "—" : Number(row.paper_three_way).toFixed(2)}</td>
                  <td>{Number(row.gain).toFixed(1)}%</td>
                </tr>
              ))}
            </tbody>
          </table>
          </div>
          <p className="bench-note">
            The paper has no Indian table. The India rows use its US sensitisation numbers with the
            Indian blood mix (Agrawal et al. 2014).
          </p>
        </div>

        <aside className="panel glass" data-in="" style={{ "--i": 4 }}>
          <span className="micro">Extra expected transplants from 3-way</span>
          <div className="key-row">
            <span className="key"><i></i><span className="micro">Simple</span></span>
            <span className="key"><i className="red"></i><span className="micro">Realistic</span></span>
          </div>
          {realisticRows.map((row, index) => (
            <div className="gain-pair" key={row.p}>
              <div className="pair-bar">
                <span className="micro on">p {Number(row.p).toFixed(1)}</span>
                <span className="pair-track">
                  <i style={{ width: ((100 * Math.max(0, Number(simpleRows[index].gain_by_expected))) / biggestGain).toFixed(1) + "%" }}></i>
                </span>
                <b className="num">{Number(simpleRows[index].gain_by_expected).toFixed(1)}%</b>
              </div>
              <div className="pair-bar">
                <span></span>
                <span className="pair-track">
                  <i className="red" style={{ width: ((100 * Math.max(0, Number(row.gain_by_expected))) / biggestGain).toFixed(1) + "%" }}></i>
                </span>
                <b className="num">{Number(row.gain_by_expected).toFixed(1)}%</b>
              </div>
            </div>
          ))}
          <span className="micro">The bar to clear is 5%.</span>
        </aside>
      </div>
    </>
  );
}
