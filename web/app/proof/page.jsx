"use client";

// Proof page: the Exact solver vs the ILP on 100 pools, plus a button that re-checks
// every pool with the browser's own copy of the code (lib/kidney.js).

import { Fragment, useEffect, useRef, useState } from "react";
import Kidney from "@/lib/kidney";
import RESULTS from "@/lib/results";
import { reduceMotion } from "@/lib/motion";
import View from "@/components/View";
import SpringNumber from "@/components/SpringNumber";
import { tiltWithPointer } from "@/components/hooks";

const comparison = RESULTS.comparison;
const pools = comparison.pools;

// Each cell starts as Python left it: plain if the two solvers agree, red if not.
function startingCells() {
  const cells = [];
  for (const pool of pools) {
    cells.push(pool.agree ? "" : "bad");
  }
  return cells;
}

export default function ProofPage() {
  return (
    <View id="view-proof" label="Solver agreement">
      <Proof />
    </View>
  );
}

function Proof() {
  const [selected, setSelected] = useState(0);
  const [cells, setCells] = useState(startingCells);
  const [browserValues, setBrowserValues] = useState({});
  const [browserMatches, setBrowserMatches] = useState(null); // null until the first re-check
  const [running, setRunning] = useState(false);
  const [hasRun, setHasRun] = useState(false);
  // Timers and frames still waiting, so we can stop them if you leave the page mid-run.
  const pendingRef = useRef({ frame: 0, timers: [] });

  useEffect(() => {
    const pending = pendingRef.current;
    return () => {
      cancelAnimationFrame(pending.frame);
      for (const timer of pending.timers) {
        clearTimeout(timer);
      }
    };
  }, []);

  function setCell(index, state) {
    setCells((old) => {
      const copy = old.slice();
      copy[index] = state;
      return copy;
    });
  }

  // Re-run every pool with the browser's copy of the code, and compare with the ILP.
  function runCheck() {
    if (running) {
      return;
    }
    setRunning(true);
    setBrowserValues({});
    setBrowserMatches(0);
    const blankCells = [];
    for (let i = 0; i < pools.length; i++) {
      blankCells.push("idle");
    }
    setCells(blankCells);

    let index = 0;
    let matches = 0;
    const pending = pendingRef.current;
    function work() {
      // A couple of pools per frame, so you can watch the cells fill in.
      const perFrame = reduceMotion() ? pools.length : 2;
      for (let done = 0; done < perFrame && index < pools.length; done++) {
        const pool = pools[index];
        const rings = Kidney.findRings(Kidney.makePool(comparison.families, pool.seed), 3);
        const values = [];
        let same = true;
        for (const saved of pool.values) {
          const value = Kidney.fastExactSolve(rings, Number(saved.p), 2000).value;
          values.push(value);
          if (Math.abs(value - Number(saved.ilp)) >= 1e-9) {
            same = false;
          }
        }
        if (same) {
          matches = matches + 1;
        }
        const cellIndex = index;
        setBrowserValues((old) => {
          const copy = Object.assign({}, old);
          copy[cellIndex] = values;
          return copy;
        });
        setCell(cellIndex, "scan");
        pending.timers.push(setTimeout(() => setCell(cellIndex, same ? "ok" : "bad"), 160));
        index = index + 1;
      }
      setBrowserMatches(matches);
      if (index < pools.length) {
        pending.frame = requestAnimationFrame(work);
      } else {
        setRunning(false);
        setHasRun(true);
      }
    }
    pending.frame = requestAnimationFrame(work);
  }

  const pool = pools[selected];
  const pValues = comparison.p_values.map((p) => Number(p).toFixed(1)).join(" and ");

  return (
    <>
      <div className="view-head">
        <div>
          <p className="micro" data-in="">{pools.length} pools · {comparison.families} families · p {pValues}</p>
          <h2 className="title reveal">Two solvers, one answer</h2>
        </div>
        <button className="text-btn" data-in="" style={{ "--i": 1 }} disabled={running} onClick={runCheck}>
          {hasRun ? "Run again" : "Re-check in browser"}
        </button>
      </div>

      <div className="proof-grid">
        <aside className="panel glass" data-in="" data-tilt="" ref={tiltWithPointer} style={{ "--i": 2 }}>
          <span className="micro">Exact vs ILP agree</span>
          <div className="read-big num proof-big">
            <SpringNumber tag="span" value={pools.length - comparison.mismatches} />
            <span style={{ color: "var(--ink-3)" }}>/{pools.length}</span>
          </div>
          <hr className="hair" />
          <span className="micro">Browser port vs ILP</span>
          <div style={{ font: "200 40px/1 var(--display)", letterSpacing: "-.04em" }} className="num">
            {browserMatches === null ? "—" : browserMatches + "/" + pools.length}
          </div>
        </aside>

        <div className="cells-wrap" data-in="" style={{ "--i": 3 }}>
          <div className="cells">
            {pools.map((cellPool, index) => {
              let className = "cell";
              if (cells[index]) {
                className = className + " " + cells[index];
              }
              if (index === selected) {
                className = className + " on";
              }
              return (
                <button
                  key={cellPool.seed}
                  className={className}
                  aria-label={"Pool seed " + cellPool.seed}
                  onMouseEnter={() => setSelected(index)}
                  onFocus={() => setSelected(index)}
                  onClick={() => setSelected(index)}
                ></button>
              );
            })}
          </div>
        </div>

        <aside className="panel glass" data-in="" style={{ "--i": 4 }}>
          <div className="panel-label">
            <span className="micro on">Seed {pool.seed}</span>
            <span className="micro">{pool.rings} rings</span>
          </div>
          <div className="detail-table" style={{ gridTemplateColumns: "auto 1fr 1fr 1fr" }}>
            <span className="micro">p</span>
            <span className="micro" style={{ textAlign: "right" }}>Exact</span>
            <span className="micro" style={{ textAlign: "right" }}>ILP</span>
            <span className="micro" style={{ textAlign: "right" }}>Browser</span>
            {pool.values.map((value, valueIndex) => {
              let browser = "—";
              if (browserValues[selected]) {
                browser = browserValues[selected][valueIndex].toFixed(3);
              }
              return (
                <Fragment key={valueIndex}>
                  <span className="micro on">{Number(value.p).toFixed(1)}</span>
                  <b className="num">{Number(value.exact).toFixed(3)}</b>
                  <b className="num">{Number(value.ilp).toFixed(3)}</b>
                  <b className="num">{browser}</b>
                </Fragment>
              );
            })}
          </div>
          <span className="micro">{pool.agree ? "Same value · agree" : "Different value · mismatch"}</span>
        </aside>
      </div>
    </>
  );
}
