"use client";

// hooks.js: small React helpers used by several pages.

import { useEffect, useState } from "react";
import { reduceMotion } from "@/lib/motion";

// 3D glass: a panel leans towards the pointer and catches a moving highlight.
// Use it as a ref:  <div data-tilt ref={tiltWithPointer}>
// React calls it with the element when it appears, and calls the function it returns when it goes.
export function tiltWithPointer(element) {
  if (!element || reduceMotion()) {
    return;
  }
  function onMove(event) {
    if (event.pointerType === "touch") {
      return;
    }
    const box = element.getBoundingClientRect();
    const x = (event.clientX - box.left) / box.width;
    const y = (event.clientY - box.top) / box.height;
    element.style.setProperty("--ry", ((x - 0.5) * 7).toFixed(2) + "deg");
    element.style.setProperty("--rx", ((0.5 - y) * 6).toFixed(2) + "deg");
    element.style.setProperty("--mx", (x * 100).toFixed(1) + "%");
    element.style.setProperty("--my", (y * 100).toFixed(1) + "%");
    element.style.setProperty("--sheen", "1");
  }
  function onLeave() {
    element.style.setProperty("--ry", "0deg");
    element.style.setProperty("--rx", "0deg");
    element.style.setProperty("--sheen", "0");
  }
  element.addEventListener("pointermove", onMove);
  element.addEventListener("pointerleave", onLeave);
  return () => {
    element.removeEventListener("pointermove", onMove);
    element.removeEventListener("pointerleave", onLeave);
  };
}

// The width and height of an element, kept up to date when it changes size.
// Use it as:  const boxRef = useRef(null);  const size = useElementSize(boxRef);
export function useElementSize(elementRef) {
  const [size, setSize] = useState({ width: 0, height: 0 });

  useEffect(() => {
    const element = elementRef.current;
    if (!element) {
      return;
    }
    function measure() {
      setSize({ width: element.clientWidth, height: element.clientHeight });
    }
    measure();
    const resizeObserver = new ResizeObserver(measure);
    resizeObserver.observe(element);
    return () => resizeObserver.disconnect();
  }, [elementRef]);

  return size;
}

// Which screens of a scrolling page are on screen right now.
// Each screen needs an id and the class "step" or "takeaway". It gives back an object
// like { "answer-why": true }, so a screen can get the "in" class and play its animation.
export function useStepsInView(sectionRef) {
  const [stepsIn, setStepsIn] = useState({});

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) {
      return;
    }
    const inNow = {};
    const observer = new IntersectionObserver(
      (entries) => {
        for (const entry of entries) {
          inNow[entry.target.id] = entry.isIntersecting;
        }
        setStepsIn(Object.assign({}, inNow));
      },
      { root: section, threshold: 0.25 }
    );
    const steps = section.querySelectorAll(".step, .takeaway");
    for (const step of steps) {
      observer.observe(step);
    }
    return () => observer.disconnect();
  }, [sectionRef]);

  return stepsIn;
}

// The style that colours a range slider's track up to its thumb.
export function sliderFill(value, min, max) {
  const fraction = (value - min) / (max - min);
  return { "--fill": (fraction * 100).toFixed(1) + "%" };
}
