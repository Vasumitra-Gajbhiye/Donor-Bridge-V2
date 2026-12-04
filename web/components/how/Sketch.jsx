"use client";

// Sketch.jsx: small drawing pieces shared by the pictures on the How it works page.
// They draw things the same way as the home page:
//   a family is two squares, the patient on top and their donor below,
//   an arrow is a gently bent line, and a red square (a kidney) travels along it.
//
//   bentLine(from, to, bend, centre)   the path of a bent line, bent towards the centre of the picture
//   KidneyArrow                        a bent arrow with a kidney travelling along it
//   FamilyPair                         one family: patient square on top, donor square below
//   circlePositions(count, x, y, r)    family ids 1..count placed evenly on a circle

import { reduceMotion } from "@/lib/motion";

// Family ids 1..count placed evenly on a circle, starting at the top.
export function circlePositions(count, centreX, centreY, radius) {
  const positions = {};
  for (let id = 1; id <= count; id++) {
    const angle = ((id - 1) / count) * Math.PI * 2 - Math.PI / 2;
    positions[id] = { x: centreX + Math.cos(angle) * radius, y: centreY + Math.sin(angle) * radius };
  }
  return positions;
}

// Rounds a number to one decimal place, for shorter SVG paths.
function r1(number) {
  return Math.round(number * 10) / 10;
}

// A bent line from `from` to `to` that stops `gap` short of both ends.
// The middle of the line is pushed sideways by `bend`.
// If `centre` is given, the line bends towards it (so rings curl inwards).
// If not, it bends to the left of its direction (so the two arrows of a swap sit apart).
// Returns the path, the bend point, and the two ends.
export function bentLine(from, to, bend, gap, centre) {
  const dx = to.x - from.x;
  const dy = to.y - from.y;
  const length = Math.sqrt(dx * dx + dy * dy);
  const ux = dx / length;
  const uy = dy / length;

  const start = { x: from.x + ux * gap, y: from.y + uy * gap };
  const end = { x: to.x - ux * gap, y: to.y - uy * gap };
  const middle = { x: (start.x + end.x) / 2, y: (start.y + end.y) / 2 };

  // The two sideways directions, at right angles to the line.
  let sideX = -uy;
  let sideY = ux;
  if (centre) {
    // Pick the side that is closer to the centre.
    const leftDistance = Math.hypot(middle.x + sideX * bend - centre.x, middle.y + sideY * bend - centre.y);
    const rightDistance = Math.hypot(middle.x - sideX * bend - centre.x, middle.y - sideY * bend - centre.y);
    if (rightDistance < leftDistance) {
      sideX = -sideX;
      sideY = -sideY;
    }
  }
  const control = { x: middle.x + sideX * bend, y: middle.y + sideY * bend };

  const d = "M" + r1(start.x) + " " + r1(start.y) + " Q" + r1(control.x) + " " + r1(control.y) + " " + r1(end.x) + " " + r1(end.y);
  return { d: d, control: control, start: start, end: end };
}

// The arrow head at the end of a bent line: a small filled triangle pointing along the curve.
function arrowHead(line, size) {
  let tx = line.end.x - line.control.x;
  let ty = line.end.y - line.control.y;
  const length = Math.hypot(tx, ty) || 1;
  tx = tx / length;
  ty = ty / length;
  const tip = line.end;
  const leftX = tip.x - tx * size * 1.6 - ty * size * 0.75;
  const leftY = tip.y - ty * size * 1.6 + tx * size * 0.75;
  const rightX = tip.x - tx * size * 1.6 + ty * size * 0.75;
  const rightY = tip.y - ty * size * 1.6 - tx * size * 0.75;
  return "M" + r1(tip.x) + " " + r1(tip.y) + " L" + r1(leftX) + " " + r1(leftY) + " L" + r1(rightX) + " " + r1(rightY) + "Z";
}

// A bent arrow from one point to another. While `travel` is true, a red kidney
// rides along it every `seconds` seconds, starting `delay` seconds late.
export function KidneyArrow({ from, to, bend, gap, centre, className, travel, seconds, delay }) {
  const line = bentLine(from, to, bend, gap, centre);
  let kidney = null;
  if (travel && !reduceMotion()) {
    // The kidney stays hidden until its first trip starts (otherwise it waits in the top corner).
    kidney = (
      <rect className="k-kidney" x="-3" y="-3" width="6" height="6" visibility="hidden">
        <set attributeName="visibility" to="visible" begin={delay + "s"} />
        <animateMotion
          dur={seconds + "s"}
          begin={delay + "s"}
          repeatCount="indefinite"
          path={line.d}
          rotate="auto"
          calcMode="spline"
          keyPoints="0;1"
          keyTimes="0;1"
          keySplines="0.65 0 0.35 1"
        />
      </rect>
    );
  }
  return (
    <g className={"k-arrow " + className}>
      <path className="k-line" d={line.d} pathLength="100" />
      <path className="k-head" d={arrowHead(line, 3.2)} />
      {kidney}
    </g>
  );
}

// A short bright dash that runs along a line, over and over, like a pulse in a wire.
// `order` staggers it: each step of order starts it a little later.
// (The movement is in globals.css: the dash is 8% of the line, and its offset slides along.)
export function Comet({ d, order, className }) {
  let fullClass = "comet";
  if (className) {
    fullClass = fullClass + " " + className;
  }
  return <path className={fullClass} d={d} pathLength="100" style={{ "--o": order || 0 }} />;
}

// One family: the patient's square on top, their donor's square below,
// and a short red bar between them (a family's own donor can't give to its own patient).
// `lit` fills the patient's square when this family is in the chosen plan.
export function FamilyPair({ x, y, size, lit, faded, label, labelX, labelY }) {
  let className = "k-family";
  if (lit) {
    className = className + " lit";
  }
  if (faded) {
    className = className + " faded";
  }
  return (
    <g className={className}>
      <rect className="k-patient" x={r1(x - size / 2)} y={r1(y - size - 1.5)} width={size} height={size} />
      <rect className="k-donor" x={r1(x - size / 2)} y={r1(y + 1.5)} width={size} height={size} />
      <path className="k-no" d={"M" + r1(x - size / 2 - 2) + " " + r1(y) + " L" + r1(x + size / 2 + 2) + " " + r1(y)} />
      {label ? <text className="k-label" x={r1(labelX)} y={r1(labelY)}>{label}</text> : null}
    </g>
  );
}
