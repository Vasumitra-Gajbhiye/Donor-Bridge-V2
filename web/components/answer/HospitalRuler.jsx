"use client";

// HospitalRuler.jsx: screen 4 of the answer page.
//
// A ruler of p from 0.5 to 1.0, cut in two at the crossover p:
//   left of it (dim):   "Swaps only"
//   right of it (red):  "Allow rings"
// Above the ruler, a band shows where real kidney programmes sit (p from 0.75 to 0.90).
// The band covers both sides of the cut, which is why the honest answer is "it depends".

import { crossover } from "@/lib/results";

// Where real programmes sit, from docs/problem_statement.md (section 7).
const REAL_LOW = 0.75;
const REAL_HIGH = 0.9;

// The ruler's ends, and where it sits in the drawing (the drawing is 640 wide).
const P_LEFT = 0.5;
const P_RIGHT = 1.0;
const X_LEFT = 40;
const X_RIGHT = 600;
const RULER_Y = 170;

function xOf(p) {
  return X_LEFT + ((p - P_LEFT) / (P_RIGHT - P_LEFT)) * (X_RIGHT - X_LEFT);
}

export default function HospitalRuler() {
  // With no crossover, rings are always worth it, so the cut sits at the left end.
  let cutP = P_LEFT;
  if (crossover !== null) {
    cutP = crossover;
  }
  const cutX = xOf(cutP);
  const bandLeft = xOf(REAL_LOW);
  const bandRight = xOf(REAL_HIGH);

  // Ticks every 0.1 along the ruler.
  const ticks = [];
  for (let tenths = 5; tenths <= 10; tenths++) {
    const p = tenths / 10;
    const x = xOf(p);
    ticks.push(
      <g key={tenths}>
        <line className="tick" x1={x} x2={x} y1={RULER_Y} y2={RULER_Y + 10} />
        <text className="tick-text" x={x} y={RULER_Y + 32}>{p.toFixed(1)}</text>
      </g>
    );
  }

  return (
    <svg className="ruler-svg" viewBox="0 20 640 260" role="img" aria-label="Real hospitals sit on both sides of the cut-off p">
      {/* The band where real programmes sit */}
      <g className="real-band">
        <rect className="band" x={bandLeft} y={70} width={bandRight - bandLeft} height={RULER_Y - 70} />
        <path className="bracket" d={"M" + bandLeft + " 80 L" + bandLeft + " 64 L" + bandRight + " 64 L" + bandRight + " 80"} />
        <text className="band-text" x={(bandLeft + bandRight) / 2} y={46}>REAL HOSPITALS</text>
      </g>

      {/* The ruler: dim on the swaps side, red on the rings side */}
      <line className="side swaps" x1={X_LEFT} x2={cutX} y1={RULER_Y} y2={RULER_Y} />
      <line className="side rings" x1={cutX} x2={X_RIGHT} y1={RULER_Y} y2={RULER_Y} />
      {ticks}

      {/* The cut */}
      <line className="cut" x1={cutX} x2={cutX} y1={30} y2={RULER_Y + 14} />
      <text className="cut-text" x={cutX} y={RULER_Y + 76}>{cutP.toFixed(2)}</text>

      <text className="side-text" x={(X_LEFT + cutX) / 2} y={RULER_Y - 22}>SWAPS ONLY</text>
      <text className="side-text red" x={(cutX + X_RIGHT) / 2} y={RULER_Y - 22}>ALLOW RINGS</text>

      <text className="axis-text" x={X_RIGHT} y={RULER_Y + 104}>p · chance one test passes →</text>
    </svg>
  );
}
