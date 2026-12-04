"use client";

// PlanTimeline.jsx: the plan came before the code.
//
// A line draws down through four moments from the git history. The 51 minutes between
// "plan and checks" and "first code" are marked in red.
// (The plan itself was drafted in October, after a quick prototype; the small note says so.)

const EVENTS = [
  { when: "22 Nov · 21:10", what: "Plan, pseudocode and a check for every file" },
  { when: "22 Nov · 22:01", what: "First solver code", gap: "51 min later" },
  { when: "25 Nov", what: "Each teammate's own file, one pull request each" },
  { when: "3 Dec", what: "Upgrades: back-ups, realistic pools, timing" }
];

export default function PlanTimeline() {
  return (
    <div className="hiw-timeline">
      <div className="hiw-timeline-line" aria-hidden="true"></div>
      {EVENTS.map((event, index) => {
        let className = "hiw-event fx";
        if (index === 0) {
          className = className + " first";
        }
        return (
          <div className={className} key={event.when} style={{ "--i": index + 4 }}>
            <i className="hiw-dot"></i>
            <span className="micro on num">{event.when}</span>
            <b>{event.what}</b>
            {event.gap ? <span className="hiw-gap micro">{event.gap}</span> : null}
          </div>
        );
      })}
      <p className="hiw-note fx" style={{ "--i": 9 }}>Drafted in October, after a quick prototype.</p>
    </div>
  );
}
