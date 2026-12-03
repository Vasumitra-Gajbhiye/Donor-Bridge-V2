"use client";

// SpringNumber.jsx: a number that springs to its new value instead of jumping.
//
// Props:
//   value     the number to show
//   decimals  how many decimal places
//   format    "" (plain), "signed" (+1.20), "percent" (+4.3%), "ms" (12 ms) or "pct" (64%)
//   tag       which element to use ("b" unless you say otherwise)
//
// The text is written straight into the element on every animation frame, so React
// does not have to redraw the page sixty times a second.

import { useEffect, useRef } from "react";
import { Spring, addTicker } from "@/lib/motion";
import { signed } from "@/lib/format";

function numberText(shown, decimals, format) {
  if (format === "signed") {
    return signed(shown, decimals);
  }
  if (format === "percent") {
    return signed(shown, decimals) + "%";
  }
  if (format === "ms") {
    return Math.round(shown) + " ms";
  }
  if (format === "pct") {
    return Math.round(shown) + "%";
  }
  return shown.toFixed(decimals);
}

export default function SpringNumber({ value, decimals, format, tag, className, id, style }) {
  const elementRef = useRef(null);
  const springRef = useRef(null);
  const activeRef = useRef(true);
  const settingsRef = useRef({ decimals: decimals || 0, format: format || "" });

  // Every number starts at 0 and springs up to its value.
  useEffect(() => {
    springRef.current = new Spring(0, 140, 18);
    elementRef.current.textContent = numberText(0, settingsRef.current.decimals, settingsRef.current.format);
    const removeTicker = addTicker((dt) => {
      if (!activeRef.current || !elementRef.current) {
        return;
      }
      const spring = springRef.current;
      activeRef.current = spring.step(dt);
      const settings = settingsRef.current;
      elementRef.current.textContent = numberText(spring.value, settings.decimals, settings.format);
    });
    return removeTicker;
  }, []);

  // A new value: aim the spring at it.
  useEffect(() => {
    settingsRef.current = { decimals: decimals || 0, format: format || "" };
    if (springRef.current) {
      springRef.current.target = value;
      activeRef.current = true;
    }
  }, [value, decimals, format]);

  // No children: the animation writes the text itself (see above).
  const Tag = tag || "b";
  return <Tag className={className} id={id} style={style} ref={elementRef}></Tag>;
}
