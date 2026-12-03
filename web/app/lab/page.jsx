"use client";

// Lab page: make any pool (same seed gives the same pool as make_pool in pool.py), drag p,
// and watch 2-way, 3-way by count and 3-way by expected change live.

import { useEffect, useMemo, useRef, useState } from "react";
import Kidney from "@/lib/kidney";
import { ringInPlan, samePlan } from "@/lib/format";
import View from "@/components/View";
import PoolGraphCanvas from "@/components/PoolGraphCanvas";
import Carousel from "@/components/Carousel";
import RingCard, { ringCardSize } from "@/components/RingCard";
import SpringNumber from "@/components/SpringNumber";
import { sliderFill, tiltWithPointer } from "@/components/hooks";

// The four ways of picking rings, in the order they are listed.
const POLICIES = [
  { key: "two", label: "2-way only", className: "policy" },
  { key: "count", label: "3-way · by count", className: "policy count" },
  { key: "expected", label: "3-way · by expected", className: "policy" },
  { key: "greedy", label: "Greedy", className: "policy" }
];

export default function LabPage() {
  return (
    <View id="view-lab" label="Pool lab">
      <Lab />
    </View>
  );
}

function Lab() {
  const [families, setFamilies] = useState(14);
  const [seed, setSeed] = useState(3);
  const [seedText, setSeedText] = useState("3");   // what is typed in the seed box
  const [p, setP] = useState(0.7);                  // where the slider is
  const [solvedP, setSolvedP] = useState(0.7);      // the p the plans were last worked out for
  const [policy, setPolicy] = useState("expected");
  const [focusRing, setFocusRing] = useState(null);
  const [shown, setShown] = useState({ plan: [], spinIn: true }); // the plan on the carousel
  const spinNextRef = useRef(true);
  const solvePendingRef = useRef(false);

  // A new pool whenever the number of families or the seed changes.
  const poolInfo = useMemo(() => {
    const pool = Kidney.makePool(families, seed);
    const rings = Kidney.findRings(pool, 3);
    const twoWayRings = rings.filter((ring) => ring.length === 2);
    // Picked by count = picked as if p were 1.0, the same plan for every p (like sweep.py).
    const countResult = Kidney.fastExactSolve(rings, 1, 500);
    return { pool: pool, rings: rings, twoWayRings: twoWayRings, countResult: countResult };
  }, [families, seed]);

  // Solve the pool at the current p with every policy.
  const solved = useMemo(() => {
    const startTime = performance.now();
    const twoWay = Kidney.fastExactSolve(poolInfo.twoWayRings, solvedP, 300);
    const expected = Kidney.fastExactSolve(poolInfo.rings, solvedP, 500);
    const greedy = Kidney.greedySolve(poolInfo.rings, solvedP);
    const milliseconds = performance.now() - startTime;
    const plans = { two: twoWay.plan, count: poolInfo.countResult.plan, expected: expected.plan, greedy: greedy };
    const values = {};
    for (const key of Object.keys(plans)) {
      values[key] = Kidney.planValue(plans[key], solvedP);
    }
    const proven = twoWay.proven && expected.proven && poolInfo.countResult.proven;
    return { plans: plans, values: values, milliseconds: milliseconds, proven: proven };
  }, [poolInfo, solvedP]);

  // Put the chosen plan on the carousel. Keep the old cards if the plan did not change
  // (so the carousel does not jump while you drag p), unless we asked for a fresh spin.
  const chosenPlan = solved.plans[policy];
  useEffect(() => {
    const spinIn = spinNextRef.current;
    spinNextRef.current = false;
    setShown((old) => {
      if (!spinIn && samePlan(old.plan, chosenPlan)) {
        return old;
      }
      return { plan: chosenPlan, spinIn: spinIn };
    });
  }, [chosenPlan]);

  function newPool(newFamilies, newSeed) {
    spinNextRef.current = true;
    setFamilies(newFamilies);
    setSeed(newSeed);
    setSeedText(String(newSeed));
  }

  function chooseSeed(value) {
    newPool(families, Math.max(0, Math.floor(Number(value) || 0)));
  }

  function choosePolicy(key) {
    spinNextRef.current = true;
    setPolicy(key);
  }

  // While the p slider moves, solve at most once per frame.
  function onPChange(event) {
    const newP = Number(event.target.value);
    setP(newP);
    if (solvePendingRef.current) {
      return;
    }
    solvePendingRef.current = true;
    requestAnimationFrame(() => {
      solvePendingRef.current = false;
      setSolvedP(Number(event.target.value));
    });
  }

  // Only light up the focused ring if it is still in the plan on show (a new pool may have none).
  let shownFocus = null;
  if (focusRing && ringInPlan(shown.plan, focusRing)) {
    shownFocus = focusRing;
  }

  const biggest = Math.max(solved.values.two, solved.values.count, solved.values.expected, solved.values.greedy, 0.0001);

  return (
    <>
      <div className="view-head">
        <div>
          <p className="micro" data-in="">Live pool</p>
          <h2 className="title reveal">Pool lab</h2>
        </div>
        <div className="stats" data-in="" style={{ "--i": 1 }}>
          <div className="stat"><span className="micro">Arrows</span><SpringNumber className="num" value={poolInfo.pool.arrows.length} /></div>
          <div className="stat"><span className="micro">Rings</span><SpringNumber className="num" value={poolInfo.rings.length} /></div>
          <div className="stat"><span className="micro">Solve</span><SpringNumber className="num" value={solved.milliseconds} format="ms" /></div>
        </div>
      </div>

      <div className="stage-grid">
        <aside className="panel glass" data-in="" style={{ "--i": 2 }}>
          <div className="control">
            <div className="control-top"><span className="micro">Families</span><b className="num">{families}</b></div>
            <input
              type="range" min="4" max="24" step="1" aria-label="Families"
              value={families}
              style={sliderFill(families, 4, 24)}
              onChange={(event) => newPool(Number(event.target.value), seed)}
            />
          </div>
          <div className="control">
            <div className="control-top"><span className="micro">Seed</span></div>
            <div className="seed-row">
              <button className="square-btn" aria-label="Previous seed" onClick={() => chooseSeed(seed - 1)}>
                <svg viewBox="0 0 14 14"><path d="M3 7h8" /></svg>
              </button>
              <input
                type="number" min="0" step="1" aria-label="Seed"
                value={seedText}
                onChange={(event) => setSeedText(event.target.value)}
                onBlur={() => chooseSeed(seedText)}
                onKeyDown={(event) => {
                  if (event.key === "Enter") {
                    chooseSeed(seedText);
                  }
                }}
              />
              <button className="square-btn" aria-label="Next seed" onClick={() => chooseSeed(seed + 1)}>
                <svg viewBox="0 0 14 14"><path d="M3 7h8M7 3v8" /></svg>
              </button>
              <button className="square-btn" aria-label="Random seed" onClick={() => chooseSeed(Math.floor(Math.random() * 10000))}>
                <svg viewBox="0 0 14 14"><path d="M2 4h3l4 6h3M2 10h3l4-6h3M10 2l2 2-2 2M10 8l2 2-2 2" /></svg>
              </button>
            </div>
          </div>
          <div className="control">
            <div className="control-top">
              <span className="micro"><span className="var">p</span> · test passes</span>
              <b className="num">{p.toFixed(2)}</b>
            </div>
            <input
              type="range" min="0.3" max="1" step="0.01" aria-label="p"
              value={p}
              style={sliderFill(p, 0.3, 1)}
              onChange={onPChange}
            />
          </div>
        </aside>

        <div className="stage" data-in="" style={{ "--i": 3 }}>
          <PoolGraphCanvas id="lab-graph" pool={poolInfo.pool} plan={chosenPlan} focus={shownFocus} />
          <div className="stage-corner tl">
            <span className="micro">{solved.proven ? "Exact · proven best" : "Best found in time"}</span>
          </div>
          <div className="stage-corner bl">
            <span className="key micro"><i></i>Plan</span>
            <span className="key micro"><i className="red"></i>Ring</span>
            <span className="key micro"><i className="faint"></i>Can give</span>
          </div>
        </div>

        <aside className="panel glass" data-in="" data-tilt="" ref={tiltWithPointer} style={{ "--i": 4 }} id="lab-policies">
          <div className="panel-label"><span className="micro">Expected transplants</span></div>
          {POLICIES.map((row) => (
            <button
              key={row.key}
              className={policy === row.key ? row.className + " on" : row.className}
              onClick={() => choosePolicy(row.key)}
            >
              <span className="micro">{row.label}</span>
              <SpringNumber tag="span" className="v num" value={solved.values[row.key]} decimals={2} />
              <span className="bar"><i style={{ width: ((solved.values[row.key] / biggest) * 100).toFixed(1) + "%" }}></i></span>
              <GainText policyKey={row.key} values={solved.values} />
            </button>
          ))}
        </aside>
      </div>

      <Carousel
        id="lab-rings"
        className="ring-carousel"
        label="Plan rings carousel"
        items={shown.plan}
        spinIn={shown.spinIn}
        emptyText="No rings in this plan"
        cardSize={ringCardSize}
        renderCard={(ring) => <RingCard ring={ring} p={solvedP} tags={[]} />}
        onFocus={(index, ring) => setFocusRing(ring)}
      />
    </>
  );
}

// The small line under each policy: how much it gains over 2-way only.
function GainText({ policyKey, values }) {
  if (policyKey === "two") {
    return <span className="gain">Baseline for gains</span>;
  }
  if (values.two === 0) {
    return <span className="gain">—</span>;
  }
  const gain = ((values[policyKey] - values.two) / values.two) * 100;
  return <SpringNumber tag="span" className="gain" value={gain} decimals={1} format="percent" />;
}
