"use client";

// Explore.jsx: the end of the home page. The four working parts (Demo, Lab, Sweep, Realistic)
// on a turning ring of cards. Click the front card to open it.

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import RESULTS, { crossoverText } from "@/lib/results";
import { clamp } from "@/lib/motion";
import Carousel from "@/components/Carousel";

// The crossover p on realistic pools, or a dash if it has not been worked out yet.
let realisticCrossoverText = "—";
if (RESULTS.realistic && RESULTS.realistic.crossover !== null && RESULTS.realistic.crossover !== undefined) {
  realisticCrossoverText = Number(RESULTS.realistic.crossover).toFixed(2);
}

const MODULES = [
  { key: "demo", label: "Demo", big: "6", meta: "Families · greedy vs exact" },
  { key: "lab", label: "Lab", big: "Live", meta: "Any pool · any p" },
  { key: "sweep", label: "Sweep", big: crossoverText(), meta: "Crossover p" },
  { key: "realistic", label: "Realistic", big: realisticCrossoverText, meta: "Crossover · realistic pools" }
];

function moduleCardSize(width) {
  const cardWidth = clamp(width * 0.24, 220, 280);
  return { width: cardWidth, height: cardWidth * 1.3 };
}

// A tiny picture for each card.
function ModuleGlyph({ kind }) {
  const parts = [];

  if (kind === "demo") {
    // Six families on a ring: one 2-way swap in white, one 3-way ring in red.
    const six = [];
    for (let i = 0; i < 6; i++) {
      const a = (i / 6) * Math.PI * 2 - Math.PI / 2;
      six.push([60 + Math.cos(a) * 46, 52 + Math.sin(a) * 30]);
    }
    parts.push(<ellipse key="ring" cx="60" cy="52" rx="46" ry="30" className="g-faint" />);
    parts.push(<path key="three" className="g-red" d={"M" + six[1].join(" ") + " L" + six[4].join(" ") + " L" + six[2].join(" ") + "Z"} />);
    parts.push(<path key="two" className="g-ink" d={"M" + six[0].join(" ") + " L" + six[3].join(" ")} />);
    for (let i = 0; i < six.length; i++) {
      parts.push(<rect key={"family" + i} x={six[i][0] - 4} y={six[i][1] - 4} width="8" height="8" />);
    }
  }

  if (kind === "lab") {
    // A bigger pool with lots of faint arrows and one ring lit up.
    const many = [];
    for (let k = 0; k < 18; k++) {
      const b = (k / 18) * Math.PI * 2;
      many.push([60 + Math.cos(b) * 50, 52 + Math.sin(b) * 32]);
    }
    for (let m = 0; m < 18; m++) {
      parts.push(<path key={"arrow" + m} className="g-faint" d={"M" + many[m].join(" ") + " L" + many[(m * 7 + 5) % 18].join(" ")} />);
    }
    parts.push(<path key="ring" className="g-ink" d={"M" + many[2].join(" ") + " L" + many[9].join(" ") + " L" + many[14].join(" ") + "Z"} />);
    for (let i = 0; i < many.length; i++) {
      parts.push(<rect key={"family" + i} x={many[i][0] - 2.5} y={many[i][1] - 2.5} width="5" height="5" />);
    }
  }

  if (kind === "sweep") {
    // Two falling lines and the crossover.
    parts.push(<path key="axes" className="g-faint" d="M4 86 H116 M4 12 V86" />);
    parts.push(<path key="expected" className="g-ink" d="M10 22 L30 34 L50 44 L70 52 L90 54 L110 54" />);
    parts.push(<path key="count" className="g-red" d="M10 22 L30 42 L50 58 L70 70 L90 78 L110 84" />);
    parts.push(<path key="cross" className="g-faint" strokeDasharray="3 3" d="M37 12 V86" />);
  }

  if (kind === "realistic") {
    // Two falling lines: realistic pools (red) against simple pools (white).
    parts.push(<path key="axes" className="g-faint" d="M4 86 H116 M4 12 V86" />);
    parts.push(<path key="simple" className="g-ink" d="M10 20 L30 30 L50 40 L70 50 L90 58 L110 64" />);
    parts.push(<path key="realistic" className="g-red" d="M10 28 L30 40 L50 52 L70 62 L90 70 L110 76" />);
  }

  return <svg viewBox="0 0 120 96" aria-hidden="true">{parts}</svg>;
}

export default function Explore() {
  const router = useRouter();
  const [frontIndex, setFrontIndex] = useState(0);
  const carouselControls = useRef(null);

  function turn(direction) {
    if (carouselControls.current) {
      carouselControls.current.turn(direction);
    }
  }

  return (
    <section className="explore">
      <div className="explore-head">
        <span className="micro">Explore</span>
        <div className="arrows">
          <span className="micro num">0{frontIndex + 1} / 0{MODULES.length}</span>
          <button className="square-btn" aria-label="Previous" onClick={() => turn(-1)}>
            <svg viewBox="0 0 14 14"><path d="M9 2 4 7l5 5" /></svg>
          </button>
          <button className="square-btn" aria-label="Next" onClick={() => turn(1)}>
            <svg viewBox="0 0 14 14"><path d="m5 2 5 5-5 5" /></svg>
          </button>
        </div>
      </div>
      <Carousel
        id="home-carousel"
        label="Sections"
        items={MODULES}
        spinIn={false}
        controls={carouselControls}
        cardSize={moduleCardSize}
        onFocus={(index) => setFrontIndex(index)}
        onPick={(index, module) => router.push("/" + module.key)}
        renderCard={(module) => (
          <div className="module-card">
            <div className="panel-label"><span className="micro on">{module.label}</span></div>
            <div className="glyph"><ModuleGlyph kind={module.key} /></div>
            <div className="row">
              <span className="big num">{module.big}</span>
              <span className="micro" style={{ textAlign: "right" }}>{module.meta}</span>
            </div>
          </div>
        )}
      />
    </section>
  );
}
