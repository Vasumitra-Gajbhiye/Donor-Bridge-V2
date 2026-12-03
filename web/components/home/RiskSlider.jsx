"use client";

// RiskSlider.jsx: step 3 on the home page. One slider (p), and the chance that
// a 2-way swap and a 3-way ring each go ahead (all k tests must pass: p to the power k).

import { useState } from "react";
import SpringNumber from "@/components/SpringNumber";
import { sliderFill } from "@/components/hooks";

const RINGS = [
  { k: 2, label: "2-way swap", className: "risk-row" },
  { k: 3, label: "3-way ring", className: "risk-row red" }
];

export default function RiskSlider() {
  const [p, setP] = useState(0.8);

  return (
    <>
      <div className="risk-top">
        <span className="micro"><span className="var">p</span> · chance one test passes</span>
        <b className="num">{p.toFixed(2)}</b>
      </div>
      <input
        type="range" min="0.4" max="1" step="0.01" aria-label="p"
        value={p}
        style={sliderFill(p, 0.4, 1)}
        onChange={(event) => setP(Number(event.target.value))}
      />
      {RINGS.map((ring) => {
        const chance = Math.pow(p, ring.k);
        // One small square per test in the ring
        const tests = [];
        for (let i = 0; i < ring.k; i++) {
          tests.push(<i key={i}></i>);
        }
        return (
          <div className={ring.className} key={ring.k}>
            <div className="risk-label">
              <span className="micro on">{ring.label}</span>
              <span className="tests">{tests}</span>
            </div>
            <div className="risk-bar"><i style={{ width: (chance * 100).toFixed(1) + "%" }}></i></div>
            <div className="risk-nums">
              <SpringNumber className="num" value={chance * 100} format="pct" />
              <span className="micro">{(ring.k * chance).toFixed(2)} expected</span>
            </div>
          </div>
        );
      })}
      <span className="micro">
        Chance the ring goes ahead · expected = <span className="var">k × p<sup>k</sup></span>
      </span>
    </>
  );
}
