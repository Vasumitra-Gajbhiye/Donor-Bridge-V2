"use client";

// Problem statement page: the problem in our own words. The home page's "Problem statement" card links here.
//
// It goes from the real-world situation to the one question the project answers:
//   1. The situation: many patients have a willing family donor whose kidney does not fit.
//   2. The fix: families swap donors, in pairs or in rings of three.
//   3. Blood groups: who can give to whom, and why the pool ends up full of O patients.
//   4. The catch: one failed final test cancels the whole ring (try it with the p switch).
//   5. The choice: each family can only be in one swap or ring, so a program must pick.
//   6. Why it is a live question in India right now (the law and the courts).
//   7. Our problem statement, and what we decided to keep simple.
//
// The India numbers come from the sources listed at the bottom of the page (Kute et al. 2025, NOTTO, PIB and others).
// The pool size, the 5% bar and the O patient / O donor counts come from data/results.json,
// so they match the rest of the site.
//
// Each section fills about one screen, and fades up gently the first time it scrolls into view.

import { useRef, useState } from "react";
import Link from "next/link";
import RESULTS from "@/lib/results";
import View from "@/components/View";
import SegmentedSwitch from "@/components/SegmentedSwitch";
import SpringNumber from "@/components/SpringNumber";
import { SwapDrawing, RingDrawing } from "@/components/home/StoryDrawings";
import BloodGroupPanel from "@/components/problem/BloodGroupPanel";
import { useBlocksSeen } from "@/components/hooks";

// The values of p you can pick in the "catch" section (the same ones the sweep uses).
const P_OPTIONS = [
  { value: 1, label: "1.0" },
  { value: 0.9, label: "0.9" },
  { value: 0.8, label: "0.8" },
  { value: 0.7, label: "0.7" },
  { value: 0.6, label: "0.6" },
  { value: 0.5, label: "0.5" }
];

// Big numbers for the "situation" section.
const INDIA_NUMBERS = [
  { big: "2.2 lakh", text: "people in India reach kidney failure every year" },
  { big: "12,491", text: "living-donor kidney transplants in India in 2025" },
  { big: "~2%", text: "of India's living-donor transplants are swaps, against 16.2% in the USA" }
];

// What has happened in India on swaps between more than two families.
const TIMELINE = [
  {
    when: "1994",
    what: "The transplant law (THOTA, Section 9(3A)) allows swaps, but is written in terms of a \"first donor\" and a \"second donor\"."
  },
  {
    when: "Apr 2026",
    what: "A Health Ministry appeal committee reads that as two families only, and turns down a four-family swap."
  },
  {
    when: "May 2026",
    what: "The Delhi High Court disagrees: the law \"does not in any manner whatsoever bar\" swaps between more than two pairs."
  },
  {
    when: "Jul 2026",
    what: "The four-family swap goes ahead in Delhi. Approval took almost six months."
  },
  {
    when: "Aug 2026",
    what: "National swap guidelines are released. We could not find their text, so any limit on ring size is still unknown."
  }
];

export default function ProblemStatementPage() {
  const sectionRef = useRef(null);
  return (
    <View id="view-problem-statement" label="Problem statement" sectionRef={sectionRef}>
      <ProblemStatement sectionRef={sectionRef} />
    </View>
  );
}

function ProblemStatement({ sectionRef }) {
  const blocksSeen = useBlocksSeen(sectionRef);

  // "ps-block" plus "in" once the block has scrolled into view (that starts its fade-up).
  function blockClass(id) {
    if (blocksSeen[id]) {
      return "ps-block in";
    }
    return "ps-block";
  }

  const families = RESULTS.sweep.families;
  const pools = RESULTS.sweep.pools;
  const threshold = Number(RESULTS.sweep.threshold);

  return (
    <div className="ps-page">
      <div className="view-head">
        <div>
          <p className="micro" data-in="">1 · Problem statement</p>
          <h2 className="title reveal">Should India allow 3-way kidney swaps?</h2>
        </div>
      </div>

      {/* 1. The situation */}
      <section className={blockClass("ps-situation")} id="ps-situation">
        <div className="ps-text fx">
          <span className="micro">The situation</span>
          <h3 className="ps-heading">A willing donor whose kidney does not fit.</h3>
          <p className="ps-line">
            Most kidney transplants in India come from a living family member. But often that person&apos;s
            kidney does not fit the patient: the blood group is wrong, or a tissue test shows the patient&apos;s
            body would reject it. The family has a donor who wants to give, and still no transplant.
          </p>
        </div>
        <div className="panel glass fx" style={{ "--i": 1 }}>
          {INDIA_NUMBERS.map((number) => (
            <div className="ps-stat" key={number.big}>
              <b className="num">{number.big}</b>
              <span className="micro">{number.text}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 2. The fix */}
      <section className={blockClass("ps-fix")} id="ps-fix">
        <div className="ps-text fx">
          <span className="micro">The fix</span>
          <h3 className="ps-heading">Families swap donors.</h3>
          <p className="ps-line">
            Family 1&apos;s donor fits Family 2&apos;s patient, and Family 2&apos;s donor fits Family 1&apos;s
            patient. So they swap, and two people get kidneys. This is a 2-way swap.
          </p>
          <p className="ps-line">
            Sometimes no pair fits, but three families do in a circle: 1 gives to 2, 2 gives to 3, 3 gives
            to 1. This is a 3-way ring. So far, 92% of India&apos;s swaps have been 2-way.
          </p>
        </div>
        {/* Two drawings, one under the other, in the same order as the text: the swap, then the ring. */}
        <div className="panel glass ps-visual ps-two-drawings fx" style={{ "--i": 1 }}>
          <div className="ps-drawing">
            <span className="micro">2-way swap · 2 people get a kidney</span>
            <SwapDrawing />
          </div>
          <div className="ps-drawing">
            <span className="micro">3-way ring · 3 people get a kidney</span>
            <RingDrawing topLabel="FAMILY 1" rightLabel="FAMILY 2" leftLabel="FAMILY 3" />
          </div>
        </div>
      </section>

      {/* 3. Blood groups */}
      <section className={blockClass("ps-blood")} id="ps-blood">
        <div className="ps-text fx">
          <span className="micro">Why it is hard</span>
          <h3 className="ps-heading">Blood groups decide who can give to whom.</h3>
          <p className="ps-line">
            There are four blood groups: O, A, B and AB. An O donor can give to anyone, and an AB patient can take
            from anyone. But it does not work the other way: an O patient can only take a kidney from an O donor.
          </p>
          <p className="ps-line">
            This is the trap. A family with an O donor almost always fits its own patient, so it never needs a
            swap. That leaves the swap group full of O patients and short of O donors. In our groups of{" "}
            {Math.round(RESULTS.left_out.families)} families, about {Math.round(RESULTS.left_out.o_patients)}{" "}
            patients are O, but only about {Math.round(RESULTS.left_out.o_donors)} donors are.
          </p>
          <p className="ps-line">
            A 2-way swap also needs a mirror-image family: an A patient with a B donor needs a B patient with an A
            donor. A 3-way ring can link three families that no swap can, but nothing can make more O donors appear.
          </p>
        </div>
        <BloodGroupPanel />
      </section>

      {/* 4. The catch */}
      <section className={blockClass("ps-catch")} id="ps-catch">
        <div className="ps-text fx">
          <span className="micro">The catch</span>
          <h3 className="ps-heading">One failed test cancels the whole ring.</h3>
          <p className="ps-line">
            Just before surgery, doctors run a final test on every donor and patient. It can fail at the last
            minute. We call the chance that one test passes <span className="var">p</span>.
          </p>
          <p className="ps-line">
            A 2-way swap needs 2 tests to pass. A 3-way ring needs 3, and if any one fails, the circle is broken
            and nobody in it gets a kidney. So a ring helps more people when it works, but it fails more often.
          </p>
        </div>
        <CatchPanel />
      </section>

      {/* 5. The choice */}
      <section className={blockClass("ps-choice")} id="ps-choice">
        <div className="ps-text fx">
          <span className="micro">The choice</span>
          <h3 className="ps-heading">Each family can only be in one ring.</h3>
          <p className="ps-line">
            A donor has only one kidney to give. If Families 1 and 2 can swap, and Families 1, 2 and 3 can form a
            ring, we must pick one of them, not both.
          </p>
          <p className="ps-line">
            In a group of {families} families there are thousands of overlapping options like this. Nobody can
            pick the best set by hand, so a program has to pick it. The set it picks is called a plan.
          </p>
        </div>
        <div className="panel glass fx" style={{ "--i": 1 }}>
          <span className="micro">Example · Family 1 is in both options</span>
          <div className="read-row">
            <i></i>
            <span className="micro on">Swap 1 ⇄ 2</span>
            <b className="num">2 people</b>
          </div>
          <div className="read-row">
            <i className="red"></i>
            <span className="micro on">Ring 1 → 2 → 3 → 1</span>
            <b className="num">3 people</b>
          </div>
          <p className="bench-note">
            The ring looks better: 3 is more than 2. But it needs one more test to pass. Which one is really
            better depends on <span className="var">p</span>.
          </p>
        </div>
      </section>

      {/* 6. Why now */}
      <section className={blockClass("ps-why-now")} id="ps-why-now">
        <div className="ps-text fx">
          <span className="micro">Why it matters now</span>
          <h3 className="ps-heading">India is still deciding.</h3>
          <p className="ps-line">
            Whether swaps of more than two families are even allowed has changed back and forth in the last year.
            A court has said yes, but the law itself has not changed, and other states could still read it the
            narrow way.
          </p>
        </div>
        <div className="panel glass fx" style={{ "--i": 1 }}>
          {TIMELINE.map((event) => (
            <div className="ps-event" key={event.when}>
              <span className="micro on">{event.when}</span>
              <span className="bench-note">{event.what}</span>
            </div>
          ))}
        </div>
      </section>

      {/* 7. Our problem statement */}
      <section className={blockClass("ps-question")} id="ps-question">
        <div className="ps-text fx">
          <span className="micro">Our problem statement</span>
          <p className="ps-question">
            At what final-test success rate <span className="var">p</span> do 3-way rings stop being worth it?
          </p>
          <p className="ps-line">
            &quot;Worth it&quot; means a plan that may use 3-way rings gives at least {threshold}% more expected
            transplants than a plan with 2-way swaps only. Three surgeries at once are harder to organise, and
            India would need clear rules, so a tiny gain is not enough.
          </p>
          <div className="ps-buttons">
            <Link className="text-btn card-btn" href="/how-it-works">See how it works</Link>
            <Link className="text-btn card-btn" href="/answer">See the answer</Link>
          </div>
        </div>
        <div className="panel glass fx" style={{ "--i": 1 }}>
          <span className="micro">What we kept simple</span>
          <ul className="ps-list">
            <li>Real patient data is private, so we make up {pools} groups of {families} families each.</li>
            <li>Only blood group and one random tissue test decide whether a donor fits a patient.</li>
            <li>Every final test passes with the same chance <span className="var">p</span>. We try p from 1.0 down to 0.5.</li>
            <li>Rings have at most 3 families. No chains started by a stranger who donates.</li>
            <li>No waiting lists, travel or hospital rules: only how many people get a kidney.</li>
          </ul>
        </div>
      </section>

      <p className="ps-sources">
        Sources: Kute et al. 2025, The Lancet Regional Health – Southeast Asia (Indian swap numbers, 2000–2024);
        NOTTO and PIB, 3 Aug 2026 (transplants in 2025, national guidelines); South First, 13 Aug 2026 (kidney
        failure each year); Delhi High Court, W.P.(C) 7473/2026, 26 May 2026; The Tribune, 22 Aug 2026.
      </p>
    </div>
  );
}

// The panel in "the catch": pick p, and see how many people a swap and a ring help on average.
function CatchPanel() {
  const [p, setP] = useState(0.8);

  // A swap helps 2 people if both its tests pass. A ring helps 3 people if all 3 of its tests pass.
  const swapChance = p * p;
  const ringChance = p * p * p;
  const swapPeople = 2 * swapChance;
  const ringPeople = 3 * ringChance;

  let verdict = "";
  if (ringPeople > swapPeople) {
    verdict = "At this p, the ring still helps more people on average than the swap.";
  } else if (ringPeople < swapPeople) {
    verdict = "At this p, the ring fails so often that the swap helps more people on average.";
  } else {
    verdict = "At this p, the ring and the swap help the same number of people on average.";
  }

  return (
    <div className="panel glass fx" style={{ "--i": 1 }}>
      <span className="micro"><span className="var">p</span> · chance one test passes</span>
      <SegmentedSwitch id="problem-p" label="p" options={P_OPTIONS} value={p} onChange={setP} />
      <div className="read-row">
        <i></i>
        <span className="micro on">2-way swap · all 2 tests pass</span>
        <SpringNumber className="num" value={swapChance * 100} decimals={0} format="pct" />
      </div>
      <div className="read-row">
        <i className="red"></i>
        <span className="micro on">3-way ring · all 3 tests pass</span>
        <SpringNumber className="num" value={ringChance * 100} decimals={0} format="pct" />
      </div>
      <hr className="hair" />
      <span className="micro">People who get a kidney, on average</span>
      <div className="read-row">
        <i></i>
        <span className="micro on">2-way swap · 2 × chance</span>
        <SpringNumber className="num" value={swapPeople} decimals={2} />
      </div>
      <div className="read-row">
        <i className="red"></i>
        <span className="micro on">3-way ring · 3 × chance</span>
        <SpringNumber className="num" value={ringPeople} decimals={2} />
      </div>
      <p className="bench-note">{verdict}</p>
    </div>
  );
}
