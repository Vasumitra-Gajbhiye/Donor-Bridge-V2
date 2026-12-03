"use client";

// Demo page: the 6-family worked example. Greedy vs Exact at p = 1.0 and 0.6.

import { useMemo, useState } from "react";
import Kidney from "@/lib/kidney";
import { planText, ringInPlan } from "@/lib/format";
import View from "@/components/View";
import PoolGraphCanvas from "@/components/PoolGraphCanvas";
import Carousel from "@/components/Carousel";
import RingCard, { ringCardSize } from "@/components/RingCard";
import SegmentedSwitch from "@/components/SegmentedSwitch";
import SpringNumber from "@/components/SpringNumber";
import { tiltWithPointer } from "@/components/hooks";

// The example pool never changes, so work it out once.
const pool = Kidney.examplePool();
const rings = Kidney.findRings(pool, 3);

const P_OPTIONS = [
  { value: 1, label: "1.0" },
  { value: 0.6, label: "0.6" }
];

export default function DemoPage() {
  return (
    <View id="view-demo" label="Six family demo">
      <Demo />
    </View>
  );
}

function Demo() {
  const [p, setP] = useState(1);
  const [shownSolver, setShownSolver] = useState("exact");
  const [hoverId, setHoverId] = useState(null);      // family under the pointer on the ring
  const [markedId, setMarkedId] = useState(null);    // family under the pointer in the list
  const [focusRing, setFocusRing] = useState(null);  // ring at the front of the carousel

  const greedyPlan = useMemo(() => Kidney.greedySolve(rings, p), [p]);
  const exactPlan = useMemo(() => Kidney.exactSolve(rings, p), [p]);
  const greedyValue = Kidney.planValue(greedyPlan, p);
  const exactValue = Kidney.planValue(exactPlan, p);

  function renderRingCard(ring) {
    const tags = [
      { text: "G", on: ringInPlan(greedyPlan, ring) },
      { text: "E", on: ringInPlan(exactPlan, ring) }
    ];
    return <RingCard ring={ring} p={p} tags={tags} />;
  }

  return (
    <>
      <div className="view-head">
        <div>
          <p className="micro" data-in="">Worked example</p>
          <h2 className="title reveal">Six families</h2>
        </div>
        <div className="head-right" data-in="" style={{ "--i": 1 }}>
          <span className="micro"><span className="var">p</span></span>
          <SegmentedSwitch id="demo-p" label="p" options={P_OPTIONS} value={p} onChange={setP} />
        </div>
      </div>

      <div className="stage-grid">
        <aside className="panel glass" data-in="" style={{ "--i": 2 }}>
          <div className="fam-head">
            <span className="micro">#</span><span className="micro">Patient</span><span></span><span className="micro">Donor</span>
          </div>
          <div id="demo-families">
            {pool.families.map((family) => (
              <div
                key={family.id}
                className={family.id === hoverId ? "fam-row hot" : "fam-row"}
                onMouseEnter={() => setMarkedId(family.id)}
                onMouseLeave={() => setMarkedId(null)}
              >
                <span className="id">{family.id}</span>
                <span className="blood">{family.patient}</span>
                <span className="giv">·</span>
                <span className="blood">{family.donor}</span>
              </div>
            ))}
          </div>
        </aside>

        <div className="stage" data-in="" style={{ "--i": 3 }}>
          <PoolGraphCanvas
            id="demo-graph"
            pool={pool}
            plan={shownSolver === "greedy" ? greedyPlan : exactPlan}
            focus={focusRing}
            markedId={markedId}
            onHover={setHoverId}
          />
          <div className="stage-corner tl">
            <span className="micro">{pool.arrows.length} arrows · {rings.length} rings</span>
          </div>
          <div className="stage-corner bl">
            <span className="key micro"><i></i>Plan</span>
            <span className="key micro"><i className="red"></i>Ring</span>
            <span className="key micro"><i className="faint"></i>Can give</span>
          </div>
        </div>

        <aside className="panel glass" data-in="" data-tilt="" ref={tiltWithPointer} style={{ "--i": 4 }}>
          <button className={shownSolver === "greedy" ? "solver on" : "solver"} onClick={() => setShownSolver("greedy")}>
            <span className="top"><span className="micro">Greedy</span><span className="tag">G</span></span>
            <SpringNumber tag="span" className="big num" value={greedyValue} decimals={2} />
            <span className="plan">{planText(greedyPlan)}</span>
          </button>
          <button className={shownSolver === "exact" ? "solver on" : "solver"} onClick={() => setShownSolver("exact")}>
            <span className="top"><span className="micro">Exact</span><span className="tag on">E</span></span>
            <SpringNumber tag="span" className="big num" value={exactValue} decimals={2} />
            <span className="plan">{planText(exactPlan)}</span>
          </button>
          <div className="delta">
            <span className="micro">Exact gains</span>
            <SpringNumber className="num" value={exactValue - greedyValue} decimals={2} format="signed" />
          </div>
        </aside>
      </div>

      <Carousel
        id="demo-rings"
        className="ring-carousel"
        label="Rings carousel"
        items={rings}
        spinIn={true}
        cardSize={ringCardSize}
        renderCard={renderRingCard}
        onFocus={(index, ring) => setFocusRing(ring)}
      />
    </>
  );
}
