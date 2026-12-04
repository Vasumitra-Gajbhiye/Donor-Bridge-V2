"use client";

// StoryDrawings.jsx: the two drawings on the home page.
//   SwapDrawing  step 1: two families swap donors (blood groups make it easy to check by eye)
//   RingDrawing  step 2: the ring 2 -> 5 -> 3 -> 2 from the six-family example
//                (the problem statement page passes its own labels to draw the ring 1 -> 2 -> 3 -> 1)
//
// Each family is two squares: the patient on top, their donor below, with a red cross
// between them (a family's own donor can't give to its own patient).
// Each arrow draws itself in, then a red square (a kidney) travels along it.

import { useLayoutEffect, useRef } from "react";
import { reduceMotion } from "@/lib/motion";

// An arrow from `from` to `to`, bent sideways by `bend`, with a red kidney travelling along it.
function StoryArrow({ from, to, bend }) {
  const pathRef = useRef(null);

  const dx = to[0] - from[0];
  const dy = to[1] - from[1];
  const length = Math.hypot(dx, dy);
  const control = [(from[0] + to[0]) / 2 - (dy / length) * bend, (from[1] + to[1]) / 2 + (dx / length) * bend];
  const d = "M" + from[0] + " " + from[1] + " Q" + control[0].toFixed(1) + " " + control[1].toFixed(1) + " " + to[0] + " " + to[1];

  // The arrowhead points along the end of the curve.
  let tx = to[0] - control[0];
  let ty = to[1] - control[1];
  const tl = Math.hypot(tx, ty) || 1;
  tx = tx / tl;
  ty = ty / tl;
  const size = 12;
  const head =
    "M" + to[0] + " " + to[1] +
    " L" + (to[0] - tx * size * 1.5 - ty * size * 0.7).toFixed(1) + " " + (to[1] - ty * size * 1.5 + tx * size * 0.7).toFixed(1) +
    " L" + (to[0] - tx * size * 1.5 + ty * size * 0.7).toFixed(1) + " " + (to[1] - ty * size * 1.5 - tx * size * 0.7).toFixed(1) + "Z";

  // The draw-in animation (draw-line in globals.css) needs the line's real length.
  useLayoutEffect(() => {
    const path = pathRef.current;
    const pathLength = path.getTotalLength() || length;
    path.style.strokeDasharray = pathLength + " " + pathLength;
    path.style.setProperty("--len", String(pathLength));
  }, [d, length]);

  return (
    <g>
      <path ref={pathRef} className="arrow" d={d} />
      <path className="head" d={head} />
      {reduceMotion() ? null : (
        <rect className="token" x="-7" y="-7" width="14" height="14">
          <animateMotion
            dur="2.6s"
            repeatCount="indefinite"
            path={d}
            rotate="auto"
            calcMode="spline"
            keyPoints="0;1"
            keyTimes="0;1"
            keySplines="0.65 0 0.35 1"
          />
        </rect>
      )}
    </g>
  );
}

function StoryFamily({ centreX, top, size, label, patientText, donorText, gap }) {
  // One letter = a blood group drawn big; a word = a small role label
  const patientClass = patientText.length > 2 ? "role" : "letter";
  const donorClass = donorText.length > 2 ? "role" : "letter";
  const middleY = top + size + gap / 2;
  const cross =
    "M" + (centreX - 9) + " " + (middleY - 9) + " L" + (centreX + 9) + " " + (middleY + 9) +
    " M" + (centreX + 9) + " " + (middleY - 9) + " L" + (centreX - 9) + " " + (middleY + 9);
  return (
    <g>
      <text className="label" x={centreX} y={top - 18}>{label}</text>
      <rect className="node patient" x={centreX - size / 2} y={top} width={size} height={size} />
      <rect className="node" x={centreX - size / 2} y={top + size + gap} width={size} height={size} />
      <text className={patientClass} x={centreX} y={top + size / 2}>{patientText}</text>
      <text className={donorClass} x={centreX} y={top + size * 1.5 + gap}>{donorText}</text>
      <line className="dash" x1={centreX} y1={top + size} x2={centreX} y2={top + size + gap} />
      <path className="no" d={cross} />
    </g>
  );
}

export function SwapDrawing() {
  return (
    <svg className="story-svg" id="svg-swap" viewBox="0 0 640 400" role="img" aria-label="Two families swap donors">
      <StoryFamily centreX={140} top={74} size={118} label="FAMILY 1" patientText="A" donorText="B" gap={58} />
      <StoryFamily centreX={500} top={74} size={118} label="FAMILY 2" patientText="B" donorText="A" gap={58} />
      <text className="label" x="320" y="138">PATIENT</text>
      <text className="label" x="320" y="314">DONOR</text>
      <StoryArrow from={[199, 309]} to={[441, 133]} bend={0} />
      <StoryArrow from={[441, 309]} to={[199, 133]} bend={0} />
    </svg>
  );
}

// The ring goes top family -> right family -> left family -> back to the top family.
// The labels default to the home page's six-family example; another page can pass its own.
export function RingDrawing({ topLabel = "FAMILY 2", rightLabel = "FAMILY 5", leftLabel = "FAMILY 3" }) {
  const size = 80;
  const gap = 30;
  return (
    <svg className="story-svg" id="svg-ring" viewBox="0 0 640 420" role="img" aria-label="Three families in a ring">
      <StoryFamily centreX={320} top={40} size={size} label={topLabel} patientText="PATIENT" donorText="DONOR" gap={gap} />
      <StoryFamily centreX={540} top={228} size={size} label={rightLabel} patientText="PATIENT" donorText="DONOR" gap={gap} />
      <StoryFamily centreX={100} top={228} size={size} label={leftLabel} patientText="PATIENT" donorText="DONOR" gap={gap} />
      {/* each donor (lower square) gives to the next family's patient (upper square) */}
      <StoryArrow from={[360, 190]} to={[500, 262]} bend={-18} />
      <StoryArrow from={[500, 378]} to={[140, 274]} bend={-30} />
      <StoryArrow from={[140, 362]} to={[280, 84]} bend={26} />
    </svg>
  );
}
