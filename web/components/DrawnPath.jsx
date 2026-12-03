"use client";

// DrawnPath.jsx: a chart line that draws itself in, like a pen.
//
// Props:
//   d             the line's SVG path
//   colour        its stroke colour
//   width         its stroke width
//   drawToken     a number; each time it goes up, the line draws in again
//   dashed        true for a dashed line that does not draw in
//
// When the chart is only resized, drawToken stays the same and the line just appears.

import { useLayoutEffect, useRef } from "react";
import { reduceMotion } from "@/lib/motion";

export default function DrawnPath({ d, colour, width, drawToken, dashed }) {
  const pathRef = useRef(null);
  const lastTokenRef = useRef(null);

  useLayoutEffect(() => {
    const path = pathRef.current;
    if (dashed) {
      path.style.strokeDasharray = "4 4";
      path.style.strokeDashoffset = "0";
      return;
    }
    const length = path.getTotalLength();
    path.style.strokeDasharray = length + " " + length;
    const drawIn = drawToken !== lastTokenRef.current && !reduceMotion();
    lastTokenRef.current = drawToken;
    if (!drawIn) {
      path.style.strokeDashoffset = "0";
      return;
    }
    // Start fully hidden, then (two frames later, so the browser notices) slide to fully shown.
    // The slide itself is the CSS transition on .fig .line in globals.css.
    path.style.strokeDashoffset = String(length);
    let frame = requestAnimationFrame(() => {
      frame = requestAnimationFrame(() => {
        path.style.strokeDashoffset = "0";
      });
    });
    return () => cancelAnimationFrame(frame);
  }, [d, drawToken, dashed]);

  const style = { stroke: colour };
  if (width) {
    style.strokeWidth = width;
  }
  return <path ref={pathRef} className="line" style={style} d={d} />;
}
