"use client";

// SegmentedSwitch.jsx: a row of buttons where a white block slides (springs) under the chosen one.
//
// Props:
//   options   [{ value, label }]
//   value     the chosen option's value
//   onChange  called with the new value

import { useLayoutEffect, useRef } from "react";

export default function SegmentedSwitch({ id, options, value, onChange, label }) {
  const rootRef = useRef(null);
  const blockRef = useRef(null);

  // Move the block under the chosen button (and again whenever the switch changes size).
  useLayoutEffect(() => {
    function placeBlock() {
      const on = rootRef.current.querySelector("button.on");
      if (!on || on.offsetWidth === 0) {
        return;
      }
      blockRef.current.style.width = on.offsetWidth + "px";
      blockRef.current.style.transform = "translateX(" + on.offsetLeft + "px)";
    }
    placeBlock();
    const resizeObserver = new ResizeObserver(placeBlock);
    resizeObserver.observe(rootRef.current);
    return () => resizeObserver.disconnect();
  }, [value]);

  return (
    <div className="seg" id={id} ref={rootRef} role="group" aria-label={label}>
      {options.map((option) => (
        <button
          key={String(option.value)}
          className={option.value === value ? "on" : ""}
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
        >
          {option.label}
        </button>
      ))}
      <span className="seg-block" ref={blockRef}></span>
    </div>
  );
}
