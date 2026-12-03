"use client";

// Home page: the glass 3D kidney, then the idea in four steps (swap, ring, risk, answer),
// the one-line takeaway, and a ring of cards to explore the working parts.

import { useEffect, useRef, useState } from "react";
import Kidney from "@/lib/kidney";
import RESULTS, { crossover, crossoverText, pBelow } from "@/lib/results";
import View from "@/components/View";
import Hero from "@/components/home/Hero";
import { SwapDrawing, RingDrawing } from "@/components/home/StoryDrawings";
import RiskSlider from "@/components/home/RiskSlider";
import AnswerChart from "@/components/home/AnswerChart";
import Explore from "@/components/home/Explore";
import { tiltWithPointer } from "@/components/hooks";

// Step 2's numbers: transplants in the six-family example with swaps only, and with rings too.
const examplePool = Kidney.examplePool();
const exampleRings = Kidney.findRings(examplePool, 3);
const exampleTwoWayRings = exampleRings.filter((ring) => ring.length === 2);
const swapsOnly = Math.round(Kidney.fastExactSolve(exampleTwoWayRings, 1).value);
const withRings = Math.round(Kidney.fastExactSolve(exampleRings, 1).value);

// Step 4's facts, from the exported sweep.
const countDropsBelowZero = pBelow("gain_by_count", 0);
let countFact = "Never loses transplants here";
if (countDropsBelowZero !== null) {
  countFact = "Loses transplants below p " + countDropsBelowZero.toFixed(2);
}
let expectedFact = "3-way always adds 5%+";
if (crossover !== null) {
  expectedFact = "3-way adds 5%+ only above p " + crossover.toFixed(2);
}

export default function HomePage() {
  const sectionRef = useRef(null);
  const sceneRef = useRef(null);

  // The kidney drifts up and tilts as you scroll past it.
  function onScroll() {
    if (sceneRef.current) {
      sceneRef.current.scroll = sectionRef.current.scrollTop;
    }
  }

  return (
    <View id="view-home" label="Home" tabIndex={-1} sectionRef={sectionRef} onScroll={onScroll}>
      <Home sectionRef={sectionRef} sceneRef={sceneRef} />
    </View>
  );
}

function Home({ sectionRef, sceneRef }) {
  // Which steps are on screen (each plays in when it scrolls into view, and again next time).
  const [stepsIn, setStepsIn] = useState({});
  const [answerDrawToken, setAnswerDrawToken] = useState(0);

  useEffect(() => {
    const section = sectionRef.current;
    try {
      section.focus({ preventScroll: true });
    } catch (error) {
      // older browsers
    }

    const inNow = {};
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          const id = entry.target.id;
          const isIn = entry.isIntersecting;
          const wasIn = inNow[id] === true;
          if (isIn === wasIn) {
            continue;
          }
          inNow[id] = isIn;
          setStepsIn(Object.assign({}, inNow));
          // The answer chart draws its lines in each time it comes into view.
          if (id === "step-answer" && isIn) {
            setAnswerDrawToken((token) => token + 1);
          }
        }
      },
      { root: section, threshold: 0.25 }
    );
    const steps = section.querySelectorAll(".step, .takeaway");
    for (const step of steps) {
      observer.observe(step);
    }
    return () => observer.disconnect();
  }, [sectionRef]);

  function stepClass(baseClass, id) {
    return stepsIn[id] ? baseClass + " in" : baseClass;
  }

  return (
    <>
      {/* Landing: one word behind the glass kidney, two in front */}
      <Hero sceneRef={sceneRef} />

      {/* The idea, one step per screen */}
      <section className={stepClass("step", "step-swap")} id="step-swap">
        <div className="step-text">
          <span className="micro fx">1 · Swap</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Two families trade donors.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>Each donor can&apos;t give to their own patient, but can give to the other family&apos;s.</p>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <SwapDrawing />
        </div>
      </section>

      <section className={stepClass("step", "step-ring")} id="step-ring">
        <div className="step-text">
          <span className="micro fx">2 · Ring</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Three families pass kidneys round a ring.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>Rings find matches that swaps miss.</p>
          <div className="step-stats fx" style={{ "--i": 3 }}>
            <div><span className="micro">Swaps only</span><b className="num">{swapsOnly}</b></div>
            <div><span className="micro">With rings</span><b className="num">{withRings}</b></div>
          </div>
          <span className="micro fx" style={{ "--i": 4 }}>Transplants · six-family example</span>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <RingDrawing />
        </div>
      </section>

      <section className={stepClass("step", "step-risk")} id="step-risk">
        <div className="step-text">
          <span className="micro fx">3 · Risk</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Every transplant needs its final test to pass.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>A ring of k goes ahead only if all k pass. Bigger rings break more often.</p>
        </div>
        <div className="step-visual glass fx risk" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <RiskSlider />
        </div>
      </section>

      <section className={stepClass("step", "step-answer")} id="step-answer">
        <div className="step-text">
          <span className="micro fx">4 · Answer</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Pick rings by expected transplants, not by count.</h2>
          <div className="facts fx" style={{ "--i": 2 }}>
            <div className="fact red"><i></i><span className="micro">Picked by count</span><b>{countFact}</b></div>
            <div className="fact"><i></i><span className="micro">Picked by expected</span><b>{expectedFact}</b></div>
          </div>
          <span className="micro fx" style={{ "--i": 3 }}>{RESULTS.sweep.families} families × {RESULTS.sweep.pools} pools · ILP</span>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <div className="panel-label"><span className="micro">Gain over 2-way only</span><span className="micro"><span className="var">p</span> →</span></div>
          <AnswerChart drawToken={answerDrawToken} />
        </div>
      </section>

      <section className={stepClass("takeaway", "step-takeaway")} id="step-takeaway">
        <span className="micro fx">In one line</span>
        <p className="takeaway-line fx" style={{ "--i": 1 }}>Bigger rings break more often. Plan by expected transplants.</p>
        <p className="step-line fx" style={{ "--i": 2 }}>
          Allow three-way swaps only while <span className="nowrap">p&thinsp;&gt;&thinsp;{crossoverText()}</span>.
        </p>
      </section>

      {/* Explore the working parts */}
      <Explore />
    </>
  );
}
