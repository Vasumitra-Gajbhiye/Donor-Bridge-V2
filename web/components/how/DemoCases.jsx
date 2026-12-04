"use client";

// DemoCases.jsx: the three demo cases of the talk, side by side, each as a small moving picture.
//
//   Normal 1  The 6-family example at p = 1.0. The picture switches between Greedy's plan and Exact's.
//   Normal 2  A random pool (14 families, seed 5, made in the browser exactly like make_pool).
//   Edge      The night before surgery: one final test fails, its ring is cancelled, and the
//             freed families are matched again (from the B6 demo, via data/results.json).
//   Below the edge case, one more boundary case: a pool with no rings at all gives 0, and nothing breaks.
//
// The pictures only move while the screen is in view.

import { useEffect, useState } from "react";
import Link from "next/link";
import Kidney from "@/lib/kidney";
import RESULTS from "@/lib/results";
import { reduceMotion } from "@/lib/motion";

// Normal 1: the worked example.
const examplePool = Kidney.examplePool();
const exampleRings = Kidney.findRings(examplePool, 3);
const exampleGreedy = Kidney.greedySolve(exampleRings, 1);
const exampleExact = Kidney.exactSolve(exampleRings, 1);

// Normal 2: a random pool.
const RANDOM_FAMILIES = 14;
const RANDOM_SEED = 5;
const randomPool = Kidney.makePool(RANDOM_FAMILIES, RANDOM_SEED);
const randomRings = Kidney.findRings(randomPool, 3);
const randomGreedy = Kidney.greedySolve(randomRings, 1);
const randomExact = Kidney.fastExactSolve(randomRings, 1, 500).plan;

// The boundary case: 4 families, seed 0.
const tinyRings = Kidney.findRings(Kidney.makePool(4, 0), 3);

// The edge case, from the night-before demo.
const story = RESULTS.night_before.story;

// Family ids 1..count placed evenly on a circle, starting at the top.
function circlePositions(count, centreX, centreY, radius) {
  const positions = {};
  for (let id = 1; id <= count; id++) {
    const angle = ((id - 1) / count) * Math.PI * 2 - Math.PI / 2;
    positions[id] = { x: centreX + Math.cos(angle) * radius, y: centreY + Math.sin(angle) * radius };
  }
  return positions;
}

// The arrows of a ring: (2, 5, 3) gives 2 → 5, 5 → 3 and 3 → 2.
function ringArrows(ring) {
  const arrows = [];
  for (let index = 0; index < ring.length; index++) {
    const next = ring[(index + 1) % ring.length];
    arrows.push([ring[index], next]);
  }
  return arrows;
}

// How many transplants a plan gives when every test passes.
function transplants(plan) {
  let total = 0;
  for (const ring of plan) {
    total = total + ring.length;
  }
  return total;
}

// One arrow from family `from` to family `to`, stopping short of the squares.
// A 2-way swap has two arrows on the same line, so each is nudged a little to its own side.
function Arrow({ from, to, positions, className, nudge, extraStyle }) {
  const start = positions[from];
  const end = positions[to];
  const dx = end.x - start.x;
  const dy = end.y - start.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / length;
  const uy = dy / length;
  // Sideways direction (at right angles to the arrow).
  const sx = -uy * nudge;
  const sy = ux * nudge;
  const gap = 12;
  const x1 = start.x + ux * gap + sx;
  const y1 = start.y + uy * gap + sy;
  const x2 = end.x - ux * (gap + 2) + sx;
  const y2 = end.y - uy * (gap + 2) + sy;
  // The arrow head: two short lines back from the tip.
  const headX1 = x2 - ux * 7 + uy * 4;
  const headY1 = y2 - uy * 7 - ux * 4;
  const headX2 = x2 - ux * 7 - uy * 4;
  const headY2 = y2 - uy * 7 + ux * 4;
  const d = "M" + x1 + " " + y1 + " L" + x2 + " " + y2 + " M" + headX1 + " " + headY1 + " L" + x2 + " " + y2 + " L" + headX2 + " " + headY2;
  return <path className={className} d={d} style={extraStyle} />;
}

// All the arrows of a plan. Swaps are white, 3-way rings red.
function PlanArrows({ plan, positions, className }) {
  const paths = [];
  for (const ring of plan) {
    let colour = "red";
    let nudge = 0;
    if (ring.length === 2) {
      colour = "ink";
      nudge = 4;
    }
    for (const arrow of ringArrows(ring)) {
      paths.push(
        <Arrow
          key={ring.join("-") + ":" + arrow.join("-")}
          from={arrow[0]}
          to={arrow[1]}
          positions={positions}
          className={"d-arrow " + colour}
          nudge={nudge}
        />
      );
    }
  }
  return <g className={className}>{paths}</g>;
}

// The family squares, with their numbers when there is room.
function Families({ count, positions, showNumbers, faded }) {
  const squares = [];
  for (let id = 1; id <= count; id++) {
    const spot = positions[id];
    let className = "d-family";
    if (faded && faded.includes(id)) {
      className = className + " faded";
    }
    squares.push(
      <g key={id} className={className}>
        <rect x={spot.x - 9} y={spot.y - 9} width="18" height="18" />
        {showNumbers ? <text x={spot.x} y={spot.y + 0.5}>{id}</text> : null}
      </g>
    );
  }
  return <>{squares}</>;
}

// Switches between 0, 1, 2, ... count - 1 every `milliseconds` while `running` is true.
function usePhase(count, milliseconds, running) {
  const [phase, setPhase] = useState(0);
  useEffect(() => {
    if (!running || reduceMotion()) {
      return;
    }
    const timer = setInterval(() => {
      setPhase((current) => (current + 1) % count);
    }, milliseconds);
    return () => clearInterval(timer);
  }, [count, milliseconds, running]);
  return phase;
}

export default function DemoCases({ active }) {
  return (
    <div className="hiw-demos">
      <GreedyVsExact
        label="Normal 1"
        title="The 6-family example"
        familyCount={6}
        greedyPlan={exampleGreedy}
        exactPlan={exampleExact}
        showNumbers={true}
        active={active}
        link="/demo"
        linkText="Open the demo"
        order={2}
      />
      <GreedyVsExact
        label="Normal 2"
        title={"A random pool · " + RANDOM_FAMILIES + " families"}
        familyCount={RANDOM_FAMILIES}
        greedyPlan={randomGreedy}
        exactPlan={randomExact}
        showNumbers={false}
        active={active}
        link="/lab"
        linkText="Try it in the Lab"
        order={3}
      />
      <NightBefore active={active} />
    </div>
  );
}

// Normal cases: the picture switches between Greedy's plan and Exact's plan.
function GreedyVsExact({ label, title, familyCount, greedyPlan, exactPlan, showNumbers, active, link, linkText, order }) {
  const phase = usePhase(2, 2400, active);
  const positions = circlePositions(familyCount, 120, 96, 72);

  // Phase 0 shows Greedy, phase 1 shows Exact. With reduced motion, show Exact.
  let showing = "greedy";
  if (phase === 1 || reduceMotion()) {
    showing = "exact";
  }

  return (
    <div className="hiw-demo glass fx" style={{ "--i": order }}>
      <div className="panel-label">
        <span className="micro on">{label}</span>
        <span className="micro">p = 1.0</span>
      </div>
      <b className="hiw-demo-title">{title}</b>
      <svg className="hiw-demo-svg" viewBox="0 0 240 192" aria-hidden="true">
        <PlanArrows plan={greedyPlan} positions={positions} className={showing === "greedy" ? "d-plan on" : "d-plan"} />
        <PlanArrows plan={exactPlan} positions={positions} className={showing === "exact" ? "d-plan on" : "d-plan"} />
        <Families count={familyCount} positions={positions} showNumbers={showNumbers} />
      </svg>
      <div className="hiw-score">
        <span className={showing === "greedy" ? "on" : ""}>
          <span className="micro">Greedy</span>
          <b className="num">{transplants(greedyPlan)}</b>
        </span>
        <span className={showing === "exact" ? "on" : ""}>
          <span className="micro">Exact</span>
          <b className="num">{transplants(exactPlan)}</b>
        </span>
      </div>
      <Link className="text-btn card-btn hiw-small-btn" href={link}>{linkText}</Link>
    </div>
  );
}

// The edge case: the night before surgery.
//   phase 0  the plan, as made
//   phase 1  one final test fails (the red crack)
//   phase 2  its whole ring is cancelled
//   phase 3  the freed families are matched again
function NightBefore({ active }) {
  const phase = usePhase(4, 1900, active);
  const positions = circlePositions(6, 120, 96, 72);

  // With reduced motion, show the end of the story.
  let shownPhase = phase;
  if (reduceMotion()) {
    shownPhase = 3;
  }

  // The plan without the cancelled ring.
  const cancelledKey = story.cancelled_ring.join("-");
  const keptRings = [];
  for (const ring of story.plan) {
    if (ring.join("-") !== cancelledKey) {
      keptRings.push(ring);
    }
  }

  const captions = [
    { micro: "Planned", big: story.planned },
    { micro: "Test " + story.failed_arrow[0] + " → " + story.failed_arrow[1] + " fails", big: story.planned },
    { micro: "Ring cancelled", big: story.without_resolve },
    { micro: "Matched again", big: story.with_resolve }
  ];
  const caption = captions[shownPhase];

  let cancelledClass = "d-plan on";
  if (shownPhase >= 2) {
    cancelledClass = "d-plan cancelled";
  }

  return (
    <div className="hiw-demo glass fx" style={{ "--i": 4 }}>
      <div className="panel-label">
        <span className="micro on hiw-edge-label">Edge case</span>
        <span className="micro">p = {story.p}</span>
      </div>
      <b className="hiw-demo-title">The night before surgery</b>
      <svg className="hiw-demo-svg" viewBox="0 0 240 192" aria-hidden="true">
        <PlanArrows plan={keptRings} positions={positions} className="d-plan on" />
        <PlanArrows plan={[story.cancelled_ring]} positions={positions} className={cancelledClass} />
        <PlanArrows plan={story.new_rings} positions={positions} className={shownPhase === 3 ? "d-plan on new" : "d-plan"} />
        <Arrow
          from={story.failed_arrow[0]}
          to={story.failed_arrow[1]}
          positions={positions}
          className={shownPhase === 1 || shownPhase === 2 ? "d-crack on" : "d-crack"}
          nudge={0}
        />
        <Families count={6} positions={positions} showNumbers={true} />
      </svg>
      <div className="hiw-score single">
        <span className="on">
          <span className="micro" key={"caption" + shownPhase}>{caption.micro}</span>
          <b className="num">{caption.big}</b>
        </span>
        <span className="hiw-dots" aria-hidden="true">
          {captions.map((one, index) => (
            <i key={index} className={index === shownPhase ? "on" : ""}></i>
          ))}
        </span>
      </div>
      <p className="hiw-boundary">
        <span className="micro on">Boundary</span>
        <span>4 families, {tinyRings.length} rings → 0 transplants. Nothing breaks.</span>
      </p>
    </div>
  );
}
