"use client";

// View.jsx: the full-screen box each page sits in.
//
// It stays empty (and hidden) until the intro has gone. Then it gets the "active" class,
// which shows it and plays the entrance (the [data-in] and .reveal animations in globals.css).

import { useReady } from "@/components/Shell";

export default function View({ id, label, sectionRef, onScroll, tabIndex, children }) {
  const ready = useReady();
  return (
    <section
      className={ready ? "view active" : "view"}
      id={id}
      aria-label={label}
      ref={sectionRef}
      onScroll={onScroll}
      tabIndex={tabIndex}
    >
      {ready ? children : null}
    </section>
  );
}
