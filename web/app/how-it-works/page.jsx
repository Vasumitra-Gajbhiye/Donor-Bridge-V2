"use client";

// How it works page: how the program gets from families to an answer.
// It follows the order of our talk (items 2 to 5 of the presentation rubric):
//
//   2. Assumptions:    cards that flip to show what changes when we drop each one.
//   3. Decomposition:  the five steps (one file each), and the plan we wrote before the code.
//   4. Algorithm:      four ways to pick a plan, the take-or-skip search, Big-O, and two checks.
//   5. Demo:           two normal cases and one edge case.
//
// Each screen plays its animation when it scrolls into view (and again next time), like the Answer page.
// A small rail on the left shows which rubric item is on screen; click a number to jump to it.

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import RESULTS from "@/lib/results";
import { reduceMotion } from "@/lib/motion";
import View from "@/components/View";
import LineChart from "@/components/LineChart";
import { tiltWithPointer, useStepsInView } from "@/components/hooks";
import AssumptionCards from "@/components/how/AssumptionCards";
import Pipeline from "@/components/how/Pipeline";
import PlanTimeline from "@/components/how/PlanTimeline";
import SolverLadder from "@/components/how/SolverLadder";
import SearchTree from "@/components/how/SearchTree";
import Referees from "@/components/how/Referees";
import DemoCases from "@/components/how/DemoCases";

// The four rubric items this page covers, and the screen each one starts on.
const CHAPTERS = [
  { number: 2, name: "Assumptions", firstScreen: "hiw-assumptions" },
  { number: 3, name: "Decomposition", firstScreen: "hiw-steps" },
  { number: 4, name: "Algorithm", firstScreen: "hiw-solvers" },
  { number: 5, name: "Demo", firstScreen: "hiw-demo" }
];

// Every screen, top to bottom, and the rubric item it belongs to (0 = none).
const SCREENS = [
  { id: "hiw-intro", chapter: 0 },
  { id: "hiw-assumptions", chapter: 2 },
  { id: "hiw-steps", chapter: 3 },
  { id: "hiw-plan-first", chapter: 3 },
  { id: "hiw-solvers", chapter: 4 },
  { id: "hiw-search", chapter: 4 },
  { id: "hiw-bigo", chapter: 4 },
  { id: "hiw-checks", chapter: 4 },
  { id: "hiw-demo", chapter: 5 },
  { id: "hiw-end", chapter: 0 }
];

export default function HowItWorksPage() {
  const sectionRef = useRef(null);
  return (
    <View id="view-how-it-works" label="How it works" sectionRef={sectionRef}>
      <HowItWorks sectionRef={sectionRef} />
    </View>
  );
}

// Scrolls the page so the screen with this id is at the top.
function jumpTo(screenId) {
  const screen = document.getElementById(screenId);
  if (!screen) {
    return;
  }
  let behavior = "smooth";
  if (reduceMotion()) {
    behavior = "auto";
  }
  screen.scrollIntoView({ behavior: behavior, block: "start" });
}

function HowItWorks({ sectionRef }) {
  const stepsIn = useStepsInView(sectionRef);

  // The Big-O chart's lines draw in again each time its screen comes into view.
  const [bigODrawCount, setBigODrawCount] = useState(0);
  const bigOIsIn = stepsIn["hiw-bigo"] === true;
  useEffect(() => {
    if (bigOIsIn) {
      setBigODrawCount((count) => count + 1);
    }
  }, [bigOIsIn]);

  // "step" plus "in" while the screen is on show.
  function stepClass(baseClass, id) {
    if (stepsIn[id]) {
      return baseClass + " in";
    }
    return baseClass;
  }

  // The rubric item on screen: the first screen (from the top) that is in view.
  let currentChapter = 0;
  for (const screen of SCREENS) {
    if (stepsIn[screen.id]) {
      currentChapter = screen.chapter;
      break;
    }
  }

  return (
    <>
      <ChapterRail currentChapter={currentChapter} />

      {/* The opening screen: the four parts of the page */}
      <section className={stepClass("takeaway hiw-intro", "hiw-intro")} id="hiw-intro">
        <span className="micro fx">How it works</span>
        <h2 className="takeaway-line fx" style={{ "--i": 1 }}>From families to a plan.</h2>
        <div className="hiw-chapters">
          {CHAPTERS.map((chapter, index) => (
            <button
              key={chapter.number}
              className="hiw-chapter fx"
              style={{ "--i": index + 2 }}
              onClick={() => jumpTo(chapter.firstScreen)}
            >
              <b className="num">{chapter.number}</b>
              <span className="micro on">{chapter.name}</span>
            </button>
          ))}
        </div>
      </section>

      {/* 2. Assumptions */}
      <section className={stepClass("step hiw-wide", "hiw-assumptions")} id="hiw-assumptions">
        <div className="step-text">
          <span className="micro fx">2 · Assumptions</span>
          <h2 className="step-title hiw-title fx" style={{ "--i": 1 }}>What we kept simple.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>Tap a card: what changes if we drop it?</p>
        </div>
        <AssumptionCards />
      </section>

      {/* 3. Decomposition: the five steps */}
      <section className={stepClass("step hiw-wide", "hiw-steps")} id="hiw-steps">
        <div className="step-text">
          <span className="micro fx">3 · Decomposition</span>
          <h2 className="step-title hiw-title fx" style={{ "--i": 1 }}>Five steps. One file each.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>Tap a step to see its plan.</p>
        </div>
        <Pipeline active={stepsIn["hiw-steps"] === true} />
      </section>

      {/* 3. Decomposition: the plan came first */}
      <section className={stepClass("step flip", "hiw-plan-first")} id="hiw-plan-first">
        <div className="step-text">
          <span className="micro fx">3 · Decomposition</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Answers before code.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>Every check already knew the hand-solved example.</p>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <PlanTimeline />
        </div>
      </section>

      {/* 4. Algorithm: four ways to pick a plan */}
      <section className={stepClass("step", "hiw-solvers")} id="hiw-solvers">
        <div className="step-text">
          <span className="micro fx">4 · Algorithm</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Four ways to pick a plan.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>We use the ILP. Exact checks it.</p>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <SolverLadder />
        </div>
      </section>

      {/* 4. Algorithm: the take-or-skip search */}
      <section className={stepClass("step flip", "hiw-search")} id="hiw-search">
        <div className="step-text">
          <span className="micro fx">4 · Algorithm</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Take it, or skip it.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>
            Exact tries both for every ring of the 6-family example, and keeps the better.
          </p>
        </div>
        <div className="step-visual glass fx" style={{ "--i": 3 }}>
          <SearchTree />
        </div>
      </section>

      {/* 4. Algorithm: Big-O meets reality */}
      <section className={stepClass("step", "hiw-bigo")} id="hiw-bigo">
        <div className="step-text">
          <span className="micro fx">4 · Algorithm</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Big-O meets reality.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>Exact hits a wall. The ILP keeps going.</p>
        </div>
        <div className="step-visual glass fx" style={{ "--i": 3 }}>
          <TimingPanel drawCount={bigODrawCount} />
        </div>
      </section>

      {/* 4. Algorithm: two checks */}
      <section className={stepClass("step flip", "hiw-checks")} id="hiw-checks">
        <div className="step-text">
          <span className="micro fx">4 · Algorithm</span>
          <h2 className="step-title fx" style={{ "--i": 1 }}>Two checks agree.</h2>
          <p className="step-line fx" style={{ "--i": 2 }}>Two solvers, and a thousand pretend nights.</p>
        </div>
        <div className="step-visual glass fx" data-tilt="" ref={tiltWithPointer} style={{ "--i": 3 }}>
          <Referees />
        </div>
      </section>

      {/* 5. Demo */}
      <section className={stepClass("step hiw-wide", "hiw-demo")} id="hiw-demo">
        <div className="step-text">
          <span className="micro fx">5 · Demo</span>
          <h2 className="step-title hiw-title fx" style={{ "--i": 1 }}>Two normal cases. One edge case.</h2>
        </div>
        <DemoCases active={stepsIn["hiw-demo"] === true} />
      </section>

      {/* The closing line */}
      <section className={stepClass("takeaway", "hiw-end")} id="hiw-end">
        <span className="micro fx">So</span>
        <p className="takeaway-line fx" style={{ "--i": 1 }}>Simple steps. Checked twice.</p>
        <div className="takeaway-btns fx" style={{ "--i": 2 }}>
          <Link className="text-btn card-btn" href="/answer">See the answer</Link>
          <Link className="text-btn card-btn" href="/demo">Run the demo</Link>
          <Link className="text-btn card-btn" href="/lab">Try it yourself</Link>
        </div>
      </section>
    </>
  );
}

// The rubric numbers down the left edge. The one on screen is lit.
function ChapterRail({ currentChapter }) {
  return (
    <nav className="hiw-rail" aria-label="Rubric items on this page">
      {CHAPTERS.map((chapter) => {
        let className = "hiw-rail-item";
        if (chapter.number === currentChapter) {
          className = className + " on";
        }
        return (
          <button
            key={chapter.number}
            className={className}
            title={chapter.name}
            aria-label={chapter.number + " " + chapter.name}
            onClick={() => jumpTo(chapter.firstScreen)}
          >
            <span className="num">{chapter.number}</span>
            <span className="hiw-rail-name">{chapter.name}</span>
          </button>
        );
      })}
    </nav>
  );
}

// "0.7 s", "24 ms" or "0.02 ms".
function timeText(milliseconds) {
  if (milliseconds >= 1000) {
    return Number((milliseconds / 1000).toPrecision(2)) + " s";
  }
  if (milliseconds >= 1) {
    return Number(milliseconds.toPrecision(2)) + " ms";
  }
  return Number(milliseconds.toPrecision(1)) + " ms";
}

// The Big-O chart: milliseconds per solve as pools grow (from timing.py, via data/results.json).
function TimingPanel({ drawCount }) {
  const timing = RESULTS.timing;
  const limitMs = Number(timing.exact_time_limit_seconds) * 1000;

  const greedyPoints = [];
  const exactPoints = [];
  const ilpPoints = [];
  let lastExactFamilies = null;
  for (const row of timing.rows) {
    greedyPoints.push({ x: row.families, y: row.greedy_ms });
    ilpPoints.push({ x: row.families, y: row.ilp_ms });
    // Exact has no time once it ran past its time limit.
    if (row.exact_ms !== null) {
      exactPoints.push({ x: row.families, y: row.exact_ms });
      lastExactFamilies = row.families;
    }
  }
  const biggestRow = timing.rows[timing.rows.length - 1];

  const series = [
    { key: "greedy", name: "Greedy", colour: "var(--ink-3)", points: greedyPoints },
    { key: "exact", name: "Exact", colour: "var(--red)", points: exactPoints },
    { key: "ilp", name: "ILP", colour: "var(--ink)", points: ilpPoints }
  ];

  const marks = [];
  if (exactPoints.length > 0) {
    const lastExact = exactPoints[exactPoints.length - 1];
    marks.push({ x: lastExact.x, y: lastExact.y, label: "TOO SLOW AFTER " + lastExactFamilies, colour: "var(--red)" });
  }
  marks.push({ x: biggestRow.families, y: biggestRow.ilp_ms, label: timeText(biggestRow.ilp_ms), colour: "var(--ink)" });

  return (
    <>
      <div className="panel-label">
        <span className="micro">Time per solve · log scale</span>
        <span className="micro">Families →</span>
      </div>
      <div className="hiw-chart">
        <LineChart
          series={series}
          xTicks={[10, 20, 30, 40, 50, 75, 100]}
          xText={(families) => String(families)}
          logY={true}
          yText={timeText}
          bar={{ y: limitMs, label: "EXACT GIVES UP AT " + timing.exact_time_limit_seconds + " S" }}
          marks={marks}
          drawToken={drawCount}
        />
      </div>
      <div className="key-row hiw-key-row">
        {series.map((one) => (
          <span className="key micro" key={one.key}>
            <i style={{ background: one.colour }}></i>
            {one.name}
          </span>
        ))}
      </div>
    </>
  );
}
