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
import { circlePositions, bentLine, KidneyArrow, FamilyPair } from "@/components/how/Sketch";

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

// Every family id that is in one of the rings of a plan.
function familiesIn(plan) {
  const ids = [];
  for (const ring of plan) {
    for (const id of ring) {
      ids.push(id);
    }
  }
  return ids;
}

// Where everything sits in each little picture (it is 240 wide and 200 tall).
const CENTRE = { x: 120, y: 100 };
const RADIUS = 70;

// Every possible arrow in the pool, drawn as a faint straight line: the choices the solver had.
function Web({ arrows, positions }) {
  const lines = [];
  for (const arrow of arrows) {
    const start = positions[arrow[0]];
    const end = positions[arrow[1]];
    lines.push(
      <line key={arrow[0] + "-" + arrow[1]} x1={start.x} y1={start.y} x2={end.x} y2={end.y} />
    );
  }
  return <g className="d-web">{lines}</g>;
}

// All the arrows of a plan, bent towards the middle. Swaps are white, 3-way rings red.
// While `travel` is true, kidneys ride along them.
function PlanArrows({ plan, positions, className, travel }) {
  const paths = [];
  let ringNumber = 0;
  for (const ring of plan) {
    let colour = "red";
    let bend = 14;
    let centre = CENTRE;
    if (ring.length === 2) {
      // A swap has two arrows between the same two families: bend each to its own side.
      colour = "ink";
      bend = 9;
      centre = null;
    }
    let arrowNumber = 0;
    for (const arrow of ringArrows(ring)) {
      paths.push(
        <KidneyArrow
          key={ring.join("-") + ":" + arrow.join("-")}
          from={positions[arrow[0]]}
          to={positions[arrow[1]]}
          bend={bend}
          gap={14}
          centre={centre}
          className={colour}
          travel={travel}
          seconds={2.4}
          delay={ringNumber * 0.35 + arrowNumber * 0.8}
        />
      );
      arrowNumber = arrowNumber + 1;
    }
    ringNumber = ringNumber + 1;
  }
  return <g className={className}>{paths}</g>;
}

// The families round the circle. Families in `litIds` are lit (they get a kidney),
// families in `fadedIds` are dimmed. Numbers sit just outside the circle when there is room.
function Families({ count, positions, showNumbers, litIds, fadedIds }) {
  const pairs = [];
  for (let id = 1; id <= count; id++) {
    const spot = positions[id];
    // The number goes a little further out from the centre than the family.
    const outX = spot.x + ((spot.x - CENTRE.x) / RADIUS) * 18;
    const outY = spot.y + ((spot.y - CENTRE.y) / RADIUS) * 18;
    let size = 8;
    if (count > 10) {
      size = 6;
    }
    pairs.push(
      <FamilyPair
        key={id}
        x={spot.x}
        y={spot.y}
        size={size}
        lit={litIds.includes(id)}
        faded={fadedIds.includes(id)}
        label={showNumbers ? String(id) : null}
        labelX={outX}
        labelY={outY}
      />
    );
  }
  return <>{pairs}</>;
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
        poolArrows={examplePool.arrows}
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
        poolArrows={randomPool.arrows}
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
// The faint web behind is every arrow in the pool; the lit families are the ones that get a kidney.
function GreedyVsExact({ label, title, familyCount, poolArrows, greedyPlan, exactPlan, showNumbers, active, link, linkText, order }) {
  const phase = usePhase(2, 3200, active);
  const positions = circlePositions(familyCount, CENTRE.x, CENTRE.y, RADIUS);

  // Phase 0 shows Greedy, phase 1 shows Exact. With reduced motion, show Exact.
  let showing = "greedy";
  if (phase === 1 || reduceMotion()) {
    showing = "exact";
  }

  let shownPlan = greedyPlan;
  if (showing === "exact") {
    shownPlan = exactPlan;
  }

  return (
    <div className="hiw-demo glass fx" style={{ "--i": order }}>
      <div className="panel-label">
        <span className="micro on">{label}</span>
        <span className="micro">p = 1.0</span>
      </div>
      <b className="hiw-demo-title">{title}</b>
      <svg className="hiw-demo-svg" viewBox="0 0 240 200" aria-hidden="true">
        <circle className="d-orbit" cx={CENTRE.x} cy={CENTRE.y} r={RADIUS} />
        <Web arrows={poolArrows} positions={positions} />
        <PlanArrows
          plan={greedyPlan}
          positions={positions}
          className={showing === "greedy" ? "d-plan on" : "d-plan"}
          travel={active && showing === "greedy"}
        />
        <PlanArrows
          plan={exactPlan}
          positions={positions}
          className={showing === "exact" ? "d-plan on" : "d-plan"}
          travel={active && showing === "exact"}
        />
        <Families
          count={familyCount}
          positions={positions}
          showNumbers={showNumbers}
          litIds={familiesIn(shownPlan)}
          fadedIds={[]}
        />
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

// Short lines bursting out from the middle of the failed arrow: the test that broke.
function Sparks({ line, on }) {
  // The middle of a bent line is halfway between its ends, pulled half way to the bend point.
  const middleX = (line.start.x + line.end.x) / 4 + line.control.x / 2;
  const middleY = (line.start.y + line.end.y) / 4 + line.control.y / 2;
  const sparks = [];
  for (let index = 0; index < 8; index++) {
    const angle = (index / 8) * Math.PI * 2 + 0.3;
    const x1 = middleX + Math.cos(angle) * 5;
    const y1 = middleY + Math.sin(angle) * 5;
    const x2 = middleX + Math.cos(angle) * 12;
    const y2 = middleY + Math.sin(angle) * 12;
    sparks.push(<line key={index} x1={x1} y1={y1} x2={x2} y2={y2} style={{ "--o": index }} />);
  }
  return (
    <g className={on ? "d-sparks on" : "d-sparks"}>
      <circle cx={middleX} cy={middleY} r="3" />
      {sparks}
    </g>
  );
}

// The edge case: the night before surgery.
//   phase 0  the plan, as made
//   phase 1  one final test fails (the arrow breaks with a spark)
//   phase 2  its whole ring is cancelled, and its families go dark
//   phase 3  the freed families are matched again (the new swap draws itself in)
function NightBefore({ active }) {
  const phase = usePhase(4, 2200, active);
  const positions = circlePositions(6, CENTRE.x, CENTRE.y, RADIUS);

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

  // Which families are lit (getting a kidney) and which are dark, at each phase.
  let litIds = familiesIn(story.plan);
  let fadedIds = [];
  if (shownPhase === 2) {
    litIds = familiesIn(keptRings);
    fadedIds = story.cancelled_ring;
  }
  if (shownPhase === 3) {
    litIds = familiesIn(keptRings).concat(familiesIn(story.new_rings));
  }

  // The failed arrow, bent the same way as it is in the plan.
  const failedLine = bentLine(positions[story.failed_arrow[0]], positions[story.failed_arrow[1]], 14, 14, CENTRE);

  return (
    <div className="hiw-demo glass fx" style={{ "--i": 4 }}>
      <div className="panel-label">
        <span className="micro on hiw-edge-label">Edge case</span>
        <span className="micro">p = {story.p}</span>
      </div>
      <b className="hiw-demo-title">The night before surgery</b>
      <svg className="hiw-demo-svg" viewBox="0 0 240 200" aria-hidden="true">
        <circle className="d-orbit" cx={CENTRE.x} cy={CENTRE.y} r={RADIUS} />
        <Web arrows={examplePool.arrows} positions={positions} />
        <PlanArrows plan={keptRings} positions={positions} className="d-plan on" travel={active} />
        <PlanArrows
          plan={[story.cancelled_ring]}
          positions={positions}
          className={cancelledClass}
          travel={active && shownPhase === 0}
        />
        <PlanArrows
          plan={story.new_rings}
          positions={positions}
          className={shownPhase === 3 ? "d-plan on new" : "d-plan"}
          travel={active && shownPhase === 3}
        />
        <path className={shownPhase === 1 || shownPhase === 2 ? "d-crack on" : "d-crack"} d={failedLine.d} />
        <Sparks line={failedLine} on={shownPhase === 1} />
        <Families count={6} positions={positions} showNumbers={true} litIds={litIds} fadedIds={fadedIds} />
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
