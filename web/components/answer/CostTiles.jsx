"use client";

// CostTiles.jsx: screen 2 of the answer page. Why rings must clear a 5% bar:
// three small pictures for the three costs of allowing 3-way rings.
//   1. More tests: a ring needs 3 tests to pass, and one failure cancels it.
//   2. Three surgeries must happen at the same time.
//   3. India would need to change its rules.

export default function CostTiles() {
  return (
    <>
      <div className="cost-top">
        <span className="micro">Rings must add at least</span>
        <b className="num">+5%</b>
      </div>
      <div className="cost-grid">
        <div className="cost fx" style={{ "--i": 4 }}>
          <TestsIcon />
          <b>3 tests, not 2</b>
        </div>
        <div className="cost fx" style={{ "--i": 5 }}>
          <SurgeriesIcon />
          <b>3 surgeries at once</b>
        </div>
        <div className="cost fx" style={{ "--i": 6 }}>
          <RulesIcon />
          <b>New rules for India</b>
        </div>
      </div>
    </>
  );
}

// Three test squares: two pass, one fails (red, crossed out).
function TestsIcon() {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <rect className="ink" x="8" y="26" width="28" height="28" />
      <rect className="ink" x="46" y="26" width="28" height="28" />
      <rect className="red" x="84" y="26" width="28" height="28" />
      <path className="ink" d="M15 40 L20 46 L30 34" />
      <path className="ink" d="M53 40 L58 46 L68 34" />
      <path className="red" d="M91 33 L105 47 M105 33 L91 47" />
    </svg>
  );
}

// One clock, with lines down to three operating tables: all at the same time.
function SurgeriesIcon() {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <circle className="ink" cx="60" cy="20" r="16" />
      <path className="ink" d="M60 10 L60 20 L68 24" />
      <path className="faint" d="M60 36 L20 58 M60 36 L60 58 M60 36 L100 58" />
      <rect className="red" x="6" y="58" width="28" height="12" />
      <rect className="red" x="46" y="58" width="28" height="12" />
      <rect className="red" x="86" y="58" width="28" height="12" />
    </svg>
  );
}

// A rule book page, with a red line through the old rule and a new one written in.
function RulesIcon() {
  return (
    <svg viewBox="0 0 120 80" aria-hidden="true">
      <path className="ink" d="M36 4 L76 4 L86 14 L86 76 L36 76 Z" />
      <path className="faint" d="M44 22 L78 22 M44 32 L78 32 M44 52 L78 52 M44 62 L70 62" />
      <path className="red" d="M40 32 L82 32" />
      <path className="ink" d="M44 42 L74 42" />
    </svg>
  );
}
