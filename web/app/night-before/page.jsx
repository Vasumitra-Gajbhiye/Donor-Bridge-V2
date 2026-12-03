"use client";

// Night-before page: what happens when a final test fails the night before surgery?
// Left: the 6-family story. One test fails, a ring is cancelled, the freed families re-solve.
// Middle: 1,000 random nights for that plan, as a histogram, next to our formula.
// Right: simulated nights vs the formula on the 20 sweep pools, at each p.
// The numbers come from night_before_story in kidney_swap/demo.py and night_before_table in
// kidney_swap/sweep.py (via web/export_results.py).

import { Fragment } from "react";
import RESULTS from "@/lib/results";
import { signed } from "@/lib/format";
import View from "@/components/View";

const nightBefore = RESULTS.night_before;

// [2, 5, 3] -> "(2 5 3)"
function ringText(ring) {
  return "(" + ring.join(" ") + ")";
}

export default function NightBeforePage() {
  return (
    <View id="view-night-before" label="The night before">
      {nightBefore ? (
        <NightBefore />
      ) : (
        <p className="empty-note">
          No night-before numbers yet. Run <code>uv run python web/export_results.py</code>
        </p>
      )}
    </View>
  );
}

function NightBefore() {
  const story = nightBefore.story;
  const giver = story.failed_arrow[0];
  const receiver = story.failed_arrow[1];

  // The tallest bar sets the scale for every bar.
  let mostNights = 1;
  for (const bar of story.nights_with) {
    mostNights = Math.max(mostNights, bar.nights);
  }

  const newRingsText = story.new_rings.length === 0 ? "no ring" : story.new_rings.map(ringText).join(" ");

  return (
    <>
      <div className="view-head">
        <div>
          <p className="micro" data-in="">
            The 6-family example · then {nightBefore.nights.toLocaleString()} simulated nights per pool
          </p>
          <h2 className="title reveal">The night before surgery</h2>
        </div>
      </div>

      <div className="proof-grid">
        <aside className="panel glass" data-in="" style={{ "--i": 2 }}>
          <span className="micro on">One test fails</span>
          <div className="read-row">
            <i></i>
            <span className="micro">Planned · {story.plan.map(ringText).join(" ")}</span>
            <b className="num">{story.planned}</b>
          </div>
          <div className="read-row">
            <i className="red"></i>
            <span className="micro">Arrow {giver} → {receiver} fails · {ringText(story.cancelled_ring)} cancelled</span>
            <b className="num">{story.without_resolve}</b>
          </div>
          <div className="read-row">
            <i className="dash"></i>
            <span className="micro">Re-solve · {newRingsText}</span>
            <b className="num">{story.with_resolve}</b>
          </div>
          <hr className="hair" />
          <p className="bench-note">
            Families {story.free_families.join(", ")} are free again. Without arrow {giver} → {receiver} they can still
            form {newRingsText}, so {story.with_resolve} of the {story.planned} planned transplants go ahead instead
            of {story.without_resolve}.
          </p>
        </aside>

        <div className="panel glass" data-in="" style={{ "--i": 3 }}>
          <div className="panel-label">
            <span className="micro on">{story.nights.toLocaleString()} random nights · p = {story.p}</span>
            <span className="micro">nights</span>
          </div>
          {story.nights_with.map((bar) => (
            <div className="pair-bar night-bar" key={bar.transplants}>
              <span className="micro on">{bar.transplants} done</span>
              <span className="pair-track">
                <i className={bar.transplants === story.planned ? "" : "red"} style={{ width: ((100 * bar.nights) / mostNights).toFixed(1) + "%" }}></i>
              </span>
              <b className="num">{bar.nights}</b>
            </div>
          ))}
          <div className="read-row">
            <i className="red"></i>
            <span className="micro">Average over the nights</span>
            <b className="num">{Number(story.simulated).toFixed(2)}</b>
          </div>
          <div className="read-row">
            <i></i>
            <span className="micro">Our formula · k × pᵏ per ring</span>
            <b className="num">{Number(story.formula).toFixed(2)}</b>
          </div>
          <p className="bench-note">
            Each night every arrow in the plan gets its final test, which passes with chance p. A ring goes ahead only
            if all of its tests pass.
          </p>
        </div>

        <aside className="panel glass" data-in="" style={{ "--i": 4 }}>
          <span className="micro on">
            {nightBefore.pools} pools of {nightBefore.families} · formula vs simulated
          </span>
          <div className="detail-table" style={{ gridTemplateColumns: "auto 1fr 1fr 1fr" }}>
            <span className="micro">p</span>
            <span className="micro" style={{ textAlign: "right" }}>Formula</span>
            <span className="micro" style={{ textAlign: "right" }}>Nights</span>
            <span className="micro" style={{ textAlign: "right" }}>Gap</span>
            {nightBefore.rows.map((row) => (
              <Fragment key={row.p}>
                <span className="micro on">{Number(row.p).toFixed(1)}</span>
                <b className="num">{Number(row.formula).toFixed(2)}</b>
                <b className="num">{Number(row.simulated).toFixed(2)}</b>
                <b className="num">{signed(Number(row.difference), 2)}</b>
              </Fragment>
            ))}
          </div>
          <p className="bench-note">
            Transplants per pool, averaged over {nightBefore.pools} pools. The biggest gap is{" "}
            {Number(nightBefore.biggest_gap).toFixed(2)}: we simulated the nights and our formula held.
          </p>
        </aside>
      </div>
    </>
  );
}
