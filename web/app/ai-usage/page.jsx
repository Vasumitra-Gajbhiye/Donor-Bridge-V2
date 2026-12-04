"use client";

// AI usage page: where we used AI (Claude) in this project, and where we did not.
//
// Each row is one part of the work. A small scale on the right shows who did it,
// from "Us" on the left to "Claude" on the right.

import View from "@/components/View";

// The five steps on the scale, from left to right.
const SCALE = ["Us", "Mostly us", "Together", "Mostly Claude", "Claude"];

// One row per part of the work. "who" is a position on the scale above (0 = Us, 4 = Claude).
const WORK = [
  {
    title: "Brainstorming and planning",
    line: "We used Claude to brainstorm ideas and to talk through what we were going to do.",
    who: 2
  },
  {
    title: "Choosing the algorithm",
    line: "Choosing the algorithm, the model and the overall approach was done by us.",
    who: 0
  },
  {
    title: "Writing the logic",
    line: "We wrote the functions ourselves. Now and then, Claude helped us work through the logic.",
    who: 1
  },
  {
    title: "Unit tests",
    line: "Claude wrote unit tests for our functions, so we could check that they give the right answers.",
    who: 4
  },
  {
    title: "Web interface",
    line: "Claude wrote most of the code for this website, following our designs and direction.",
    who: 3
  }
];

export default function AiUsagePage() {
  return (
    <View id="view-ai-usage" label="AI usage">
      <AiUsage />
    </View>
  );
}

// The little scale: five steps, with the one that matches "who" lit up.
function WhoScale({ who }) {
  const steps = [];
  for (let position = 0; position < SCALE.length; position = position + 1) {
    let className = "who-step";
    if (position === who) {
      className = "who-step on";
    }
    steps.push(<span key={position} className={className}></span>);
  }

  return (
    <div className="who-scale" aria-label={"Done by: " + SCALE[who]}>
      <div className="who-track">{steps}</div>
      <div className="who-ends micro">
        <span>Us</span>
        <span>Claude</span>
      </div>
      <span className="who-label">{SCALE[who]}</span>
    </div>
  );
}

function AiUsage() {
  return (
    <div className="ps-page">
      <div className="view-head">
        <div>
          <p className="micro" data-in="">AI usage</p>
          <h2 className="title reveal">How we used AI.</h2>
        </div>
      </div>

      <p className="ps-line ai-intro" data-in="" style={{ "--i": 1 }}>
        We used Claude, an AI assistant by Anthropic, as a helper. The key decisions were ours. Claude helped us
        think, test and build the website.
      </p>

      <div className="ai-list">
        {WORK.map((item, index) => (
          <div key={item.title} className="ai-row glass" data-in="" style={{ "--i": index + 2 }}>
            <div className="ai-text">
              <span className="micro on">{item.title}</span>
              <p className="bench-note">{item.line}</p>
            </div>
            <WhoScale who={item.who} />
          </div>
        ))}
      </div>
    </div>
  );
}
