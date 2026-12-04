"use client";

// Assumptions page: everything we assumed, and the rules every plan must follow.
//
//   1. Model assumptions: how we make up the pools (cards, the blood mix with an India / USA switch,
//      the blood rules, and how one shared p makes rings riskier).
//   2. Optimisation constraints: the rules the ILP solver obeys (kidney_swap/ilp.py).
//   3. Data and realism limits: where our numbers are simpler than real life.
//   4. What if we drop one?: cards that flip to show what changes when we drop each assumption.
//
// The numbers match kidney_swap/pool.py and kidney_swap/main.py. The pool size, the number of pools
// and the 5% bar come from data/results.json, so they match the Sweep page.

import RESULTS from "@/lib/results";
import View from "@/components/View";
import {
  BloodMixPanel,
  BloodRulesDrawing,
  RingChanceDrawing,
  OneRingDrawing,
  SensitisationPanel,
  GainBarPanel
} from "@/components/assumptions/Drawings";
import DropCards from "@/components/assumptions/DropCards";

export default function AssumptionsPage() {
  return (
    <View id="view-assumptions" label="Assumptions and constraints">
      <Assumptions />
    </View>
  );
}

// One small card: a big token (a number or a symbol) and one line of text.
function Card({ token, title, line, index }) {
  return (
    <div className="as-card glass" data-in="" style={{ "--i": index }}>
      <b className="as-token num">{token}</b>
      <span className="micro on">{title}</span>
      <p className="bench-note">{line}</p>
    </div>
  );
}

function Assumptions() {
  const families = RESULTS.sweep.families;
  const pools = RESULTS.sweep.pools;
  const threshold = Number(RESULTS.sweep.threshold);

  const modelCards = [
    { token: pools + " × " + families, title: "Made-up pools", line: "Real patient data is private, so we generate " + pools + " pools of " + families + " families." },
    { token: "India", title: "Blood groups", line: "Patients and donors both follow India's blood-group mix." },
    { token: "11%", title: "Who joins", line: "A family joins if blood does not fit, or their own tissue test fails (11%)." },
    { token: "89%", title: "Arrows", line: "Donor fits patient when blood fits and a random tissue test passes (89%)." },
    { token: "p", title: "One shared p", line: "Every final test passes with the same chance p, on its own. We try 1.0 down to 0.5." },
    { token: "≤ 3", title: "Ring size", line: "Swaps of 2 or rings of 3. No chains started by a stranger who donates." },
    { token: "1×", title: "One run", line: "Each pool is matched once. Nobody joins or leaves while we match." },
    { token: "1 = 1", title: "Every transplant equal", line: "We count transplants only. No priority for age, waiting time or travel." }
  ];

  const solverCards = [
    { token: "0 / 1", title: "Take or skip", line: "Each possible ring is a yes / no choice." },
    { token: "≤ 1", title: "One ring per family", line: "A donor has one kidney, so a family is in at most one chosen ring." },
    { token: "→", title: "Real arrows only", line: "Every step of a ring must be a donor who fits the next patient." },
    { token: "max", title: "Goal", line: "Most expected transplants. A ring of k families is worth k × pᵏ." }
  ];

  const limitCards = [
    { token: "US", title: "No Indian tissue data", line: "The Realistic page borrows US sensitisation numbers (Saidman et al. 2006)." },
    { token: "11%", title: "One number for everyone", line: "Real patients range from 5% to 90% tissue-test failure." },
    { token: "3 only", title: "Back-ups", line: "Only 3-way rings get a back-up swap. A failed 2-way swap has none." },
    { token: threshold + "%", title: "Our bar for 'worth it'", line: "3-way rings must add " + threshold + "% more transplants. This is our choice, not a medical rule." }
  ];

  return (
    <div className="ps-page">
      <div className="view-head">
        <div>
          <p className="micro" data-in="">Assumptions &amp; constraints</p>
          <h2 className="title reveal">What we assumed, and the rules every plan follows.</h2>
        </div>
      </div>

      {/* 1. Model assumptions */}
      <section className="as-section">
        <div className="as-section-head" data-in="" style={{ "--i": 1 }}>
          <span className="micro">01 · Model assumptions</span>
          <h3 className="ps-heading">A simple, made-up pool.</h3>
        </div>
        <div className="as-grid">
          {modelCards.map((card, index) => (
            <Card key={card.title} token={card.token} title={card.title} line={card.line} index={index + 2} />
          ))}
        </div>
        <div className="as-visuals">
          <BloodMixPanel />
          <div className="panel glass">
            <span className="micro">Blood rules · donor → patient</span>
            <BloodRulesDrawing />
            <p className="bench-note">Each group also gives to itself. An O patient can only take an O kidney.</p>
          </div>
          <RingChanceDrawing />
        </div>
      </section>

      {/* 2. Optimisation constraints */}
      <section className="as-section">
        <div className="as-section-head">
          <span className="micro">02 · Optimisation constraints</span>
          <h3 className="ps-heading">The rules the solver must obey.</h3>
        </div>
        <div className="as-grid">
          {solverCards.map((card) => (
            <Card key={card.title} token={card.token} title={card.title} line={card.line} index={0} />
          ))}
        </div>
        <div className="as-visuals as-two">
          <div className="panel glass">
            <span className="micro">Family 1 can be in one, not both</span>
            <OneRingDrawing />
          </div>
          <div className="panel glass as-formula">
            <span className="micro">The same rules, as maths</span>
            <p className="mono">maximise &nbsp;Σ k · pᵏ · x<sub>ring</sub></p>
            <p className="mono">each family: &nbsp;Σ x<sub>ring</sub> ≤ 1</p>
            <p className="mono">each ring: &nbsp;x<sub>ring</sub> ∈ {"{0, 1}"}, &nbsp;k ≤ 3</p>
            <p className="bench-note">Solved with an ILP (pulp + HiGHS).</p>
          </div>
        </div>
      </section>

      {/* 3. Data and realism limits */}
      <section className="as-section">
        <div className="as-section-head">
          <span className="micro">03 · Data &amp; realism limits</span>
          <h3 className="ps-heading">Where real life is messier.</h3>
        </div>
        <div className="as-grid">
          {limitCards.map((card) => (
            <Card key={card.title} token={card.token} title={card.title} line={card.line} index={0} />
          ))}
        </div>
        <div className="as-visuals as-two">
          <SensitisationPanel />
          <GainBarPanel />
        </div>
      </section>

      {/* 4. What changes if we drop an assumption (as-drop lets the card pictures move) */}
      <section className="as-section as-drop">
        <div className="as-section-head">
          <span className="micro">04 · What if we drop one?</span>
          <h3 className="ps-heading">Tap a card: what changes without it?</h3>
        </div>
        <DropCards />
      </section>

      <p className="ps-sources">
        Sources: Agrawal et al. 2014, Asian Journal of Transfusion Science (India blood mix); Saidman et al. 2006,
        Transplantation 81(5) (US blood mix, sensitisation groups). The 11% tissue-test figure is from our original
        plan.
      </p>
    </div>
  );
}
