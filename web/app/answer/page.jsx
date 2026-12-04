"use client";

// Answer page: the project's answer, one screen at a time (like the home page).
//
//   1. The verdict: drag p and see whether 3-way rings are worth allowing.
//   2. Why a 5% bar: rings cost more than just the extra risk.
//   3. The evidence: the gain at each tested p, against the 5% bar.
//   4. Real hospitals: their p sits right around the cut-off, so "it depends".
//   Then one closing line, with links to the numbers.
//
// Each screen plays its animation when it scrolls into view (and again next time).

import { useRef } from "react";
import Link from "next/link";
import { crossoverText } from "@/lib/results";
import View from "@/components/View";
import { tiltWithPointer, useStepsInView } from "@/components/hooks";
import VerdictPanel from "@/components/answer/VerdictPanel";
import CostTiles from "@/components/answer/CostTiles";
import GainBars from "@/components/answer/GainBars";
import HospitalRuler from "@/components/answer/HospitalRuler";

export default function AnswerPage() {
  const sectionRef = useRef(null);
  return (
    <View id="view-answer" label="The answer" sectionRef={sectionRef}>
      <Answer sectionRef={sectionRef} />
    </View>
  );
}

function Answer({ sectionRef }) {
  const stepsIn = useStepsInView(sectionRef);

  // "step" plus "in" while the screen is on show.
  function stepClass(baseClass, id) {
    if (stepsIn[id]) {
      return baseClass + " in";
    }
    return baseClass;
  }

  return (
    <>
      {/* 1. The verdict */}
      <section className={stepClass("step", "answer-verdict")} id="answer-verdict">
        <div className="step-text">
          <span className="micro fx">The answer</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>
            Allow 3-way rings only if <span className="nowrap">p&thinsp;&gt;&thinsp;{crossoverText()}</span>.
          </h2>
          <p className="step-line fx" style={{ "--i": 2 }}>Drag <span className="var">p</span> and watch the verdict flip.</p>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <VerdictPanel />
        </div>
      </section>

      {/* 2. Why a 5% bar (picture on the left, so the screens alternate) */}
      <section className={stepClass("step flip", "answer-why")} id="answer-why">
        <div className="step-text">
          <span className="micro fx">The bar</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Rings must earn 5% more.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>They cost more than swaps.</p>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <CostTiles />
        </div>
      </section>

      {/* 3. The evidence */}
      <section className={stepClass("step", "answer-bars")} id="answer-bars">
        <div className="step-text">
          <span className="micro fx">The evidence</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>The gain shrinks as tests fail.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>20 pretend groups of 100 families.</p>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <div className="panel-label">
            <span className="micro">Extra transplants with rings</span>
            <span className="micro"><span className="var">p</span> →</span>
          </div>
          <GainBars />
        </div>
      </section>

      {/* 4. Real hospitals */}
      <section className={stepClass("step flip", "answer-real")} id="answer-real">
        <div className="step-text">
          <span className="micro fx">Real hospitals</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>They sit right on the line.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>Real programmes pass 75–90% of tests.</p>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <HospitalRuler />
        </div>
      </section>

      {/* The closing line */}
      <section className={stepClass("takeaway", "answer-end")} id="answer-end">
        <span className="micro fx">So</span>
        <p className="takeaway-line fx" style={{ "--i": 1 }}>It depends on how good the hospitals are.</p>
        <div className="takeaway-btns fx" style={{ "--i": 2 }}>
          <Link className="text-btn card-btn" href="/sweep">See the numbers</Link>
          <Link className="text-btn card-btn" href="/lab">Try it yourself</Link>
        </div>
      </section>
    </>
  );
}
