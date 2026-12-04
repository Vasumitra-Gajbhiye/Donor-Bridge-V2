"use client";

// View.jsx: the full-screen box each page sits in.
//
// It stays empty (and hidden) until the intro has gone. Then it gets the "active" class,
// which shows it and plays the entrance (the [data-in] and .reveal animations in globals.css).
//
// The box scrolls on its own, so the footer goes in here, after the page's content.

import { useReady } from "@/components/Shell";
import Footer from "@/components/Footer";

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
      {ready ? <Footer /> : null}
    </section>
  );
}
