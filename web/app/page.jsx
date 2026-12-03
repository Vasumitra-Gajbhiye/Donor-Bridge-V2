"use client";

// Home page: the glass 3D kidney, then three cards (the problem, how it works, the answer),
// each with a picture, a short text and a button to its own page, then a ring of cards
// to explore the working parts.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { crossoverText } from "@/lib/results";
import View from "@/components/View";
import Hero from "@/components/home/Hero";
import { RingDrawing } from "@/components/home/StoryDrawings";
import RiskSlider from "@/components/home/RiskSlider";
import AnswerChart from "@/components/home/AnswerChart";
import Explore from "@/components/home/Explore";
import { tiltWithPointer } from "@/components/hooks";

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
  // Which cards are on screen (each plays in when it scrolls into view, and again next time).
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
          if (id === "card-answer" && isIn) {
            setAnswerDrawToken((token) => token + 1);
          }
        }
      },
      { root: section, threshold: 0.25 }
    );
    const steps = section.querySelectorAll(".step");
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

      {/* Three cards: the problem, how it works, the answer. Each button opens its own page. */}
      <section className={stepClass("step", "card-problem")} id="card-problem">
        <div className="step-text">
          <span className="micro fx">1 · Problem statement</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Some kidneys don&apos;t fit. Families can swap.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>
            Families trade donors in pairs or in rings of three. But a last-minute test can fail and cancel a whole ring.
            So when do 3-way rings stop being worth it?
          </p>
          <Link className="text-btn card-btn fx" style={{ "--i": 3 }} href="/problem-statement">Read the problem statement</Link>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <RingDrawing />
        </div>
      </section>

      {/* This card has its picture on the left (the "flip" class), so the layout alternates. */}
      <section className={stepClass("step flip", "card-how")} id="card-how">
        <div className="step-text">
          <span className="micro fx">2 · How it works</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>We score each plan by expected transplants.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>
            We make pretend groups of families, plan them with and without 3-way rings, and count how many people
            really get a kidney as tests pass less often.
          </p>
          <Link className="text-btn card-btn fx" style={{ "--i": 3 }} href="/how-it-works">See how it works</Link>
        </div>
        <div className="step-visual glass fx risk" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <RiskSlider />
        </div>
      </section>

      <section className={stepClass("step", "card-answer")} id="card-answer">
        <div className="step-text">
          <span className="micro fx">3 · The answer</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>
            Allow 3-way rings only while <span className="nowrap">p&thinsp;&gt;&thinsp;{crossoverText()}</span>.
          </h2>
          <p className="step-line fx" style={{ "--i": 2 }}>
            Above that, rings give at least 5% more transplants. Below it, the extra risk is not worth it.
          </p>
          <Link className="text-btn card-btn fx" style={{ "--i": 3 }} href="/answer">See the answer</Link>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <div className="panel-label"><span className="micro">Gain over 2-way only</span><span className="micro"><span className="var">p</span> →</span></div>
          <AnswerChart drawToken={answerDrawToken} />
        </div>
      </section>

      {/* Explore the working parts */}
      <Explore />
    </>
  );
}
