"use client";

// Left-out page: who gets no transplant, and why it is mostly O patients.
// The numbers come from left_out_summary in kidney_swap/main.py (via web/export_results.py).
// One square per family of one pool (seed 0); the panels show averages over all the sweep's pools.

import { useState } from "react";
import RESULTS from "@/lib/results";
import View from "@/components/View";
import SegmentedSwitch from "@/components/SegmentedSwitch";
import SpringNumber from "@/components/SpringNumber";

const leftOut = RESULTS.left_out;

const POLICY_OPTIONS = [
  { value: "two_way", label: "2-way only" },
  { value: "three_way", label: "3-way allowed" }
];

// Is this family left out under the chosen policy?
function isLeftOut(family, policy) {
  if (policy === "two_way") {
    return family.left_out_two_way;
  }
  return family.left_out_three_way;
}

// An O patient whose donor is not O: the families that are hardest to help.
function isOPatientWithNonODonor(family) {
  return family.patient === "O" && family.donor !== "O";
}

// The class for one square: matched (solid), left out O patient with non-O donor (red), other left out (empty).
function cellClass(family, policy, selectedId) {
  let className = "cell";
  if (isLeftOut(family, policy)) {
    if (isOPatientWithNonODonor(family)) {
      className = className + " bad";
    } else {
      className = className + " idle";
    }
  } else {
    className = className + " ok";
  }
  if (family.id === selectedId) {
    className = className + " on";
  }
  return className;
}

// The left-out pair types, biggest first, e.g. [["O-B", 20.2], ["O-A", 16.2], ...].
function sortedPairTypes(pairTypes) {
  const list = [];
  for (const pairType in pairTypes) {
    list.push([pairType, Number(pairTypes[pairType])]);
  }
  list.sort((first, second) => second[1] - first[1]);
  return list;
}

export default function LeftOutPage() {
  return (
    <View id="view-left-out" label="Who is left out">
      {leftOut ? (
        <LeftOut />
      ) : (
        <p className="empty-note">
          No left-out numbers yet. Run <code>uv run python web/export_results.py</code>
        </p>
      )}
    </View>
  );
}

function LeftOut() {
  const [policy, setPolicy] = useState("three_way");
  const families = leftOut.example.families;
  const [selectedId, setSelectedId] = useState(families.length > 0 ? families[0].id : null);

  const averages = leftOut[policy];

  // Count the squares in the example pool, for the legend.
  let matchedCount = 0;
  let redCount = 0;
  let otherCount = 0;
  for (const family of families) {
    if (!isLeftOut(family, policy)) {
      matchedCount = matchedCount + 1;
    } else if (isOPatientWithNonODonor(family)) {
      redCount = redCount + 1;
    } else {
      otherCount = otherCount + 1;
    }
  }

  let selected = null;
  for (const family of families) {
    if (family.id === selectedId) {
      selected = family;
    }
  }

  const pairTypes = sortedPairTypes(averages.pair_types).slice(0, 6);
  const biggestPairCount = pairTypes.length > 0 ? pairTypes[0][1] : 1;

  return (
    <>
      <div className="view-head">
        <div>
          <p className="micro" data-in="">
            {RESULTS.sweep.families} families × {leftOut.pools} pools · best plan at p = 1.0
          </p>
          <h2 className="title reveal">Who is left out</h2>
        </div>
        <div data-in="" style={{ "--i": 1 }}>
          <SegmentedSwitch id="left-out-policy" label="Policy" options={POLICY_OPTIONS} value={policy} onChange={setPolicy} />
        </div>
      </div>

      <div className="proof-grid">
        <aside className="panel glass" data-in="" style={{ "--i": 2 }}>
          <span className="micro">O patients never matched · any plan</span>
          <SpringNumber tag="div" className="read-big num" value={Number(leftOut.o_shortfall)} decimals={1} />
          <span className="micro">
            of {Number(leftOut.o_patients).toFixed(1)} O patients, with only {Number(leftOut.o_donors).toFixed(1)} O donors per pool
          </span>
          <hr className="hair" />
          {/* key={policy}: a new policy makes fresh rows, so the numbers spring again */}
          <div key={policy}>
            <div className="read-row">
              <i className="dash"></i>
              <span className="micro">Families left out</span>
              <SpringNumber className="num" value={Number(averages.left_out)} decimals={1} />
            </div>
            <div className="read-row">
              <i></i>
              <span className="micro">O patients matched</span>
              <SpringNumber className="num" value={Number(averages.o_patients_matched)} decimals={1} />
            </div>
            <div className="read-row">
              <i className="red"></i>
              <span className="micro">O patient, non-O donor</span>
              <SpringNumber className="num" value={Number(averages.o_with_non_o_donor_share)} decimals={0} format="pct" />
            </div>
          </div>
          <span className="micro">An O patient can only take a kidney from an O donor. No algorithm can make more O donors.</span>
        </aside>

        <div className="cells-wrap" data-in="" style={{ "--i": 3 }}>
          <div className="cells">
            {families.map((family) => (
              <button
                key={family.id}
                className={cellClass(family, policy, selectedId)}
                aria-label={"Family " + family.id + ": patient " + family.patient + ", donor " + family.donor}
                onMouseEnter={() => setSelectedId(family.id)}
                onFocus={() => setSelectedId(family.id)}
                onClick={() => setSelectedId(family.id)}
              ></button>
            ))}
          </div>
        </div>

        <aside className="panel glass" data-in="" style={{ "--i": 4 }}>
          <div className="panel-label">
            <span className="micro on">Pool seed {leftOut.example.seed}</span>
            <span className="micro">{families.length} families</span>
          </div>
          <div className="read-row">
            <i></i>
            <span className="micro">Matched</span>
            <b className="num">{matchedCount}</b>
          </div>
          <div className="read-row">
            <i className="red"></i>
            <span className="micro">Left out · O patient, non-O donor</span>
            <b className="num">{redCount}</b>
          </div>
          <div className="read-row">
            <i className="dash"></i>
            <span className="micro">Left out · other</span>
            <b className="num">{otherCount}</b>
          </div>

          {selected ? (
            <div className="panel-label">
              <span className="micro on">Family {selected.id}</span>
              <span className="micro">
                patient {selected.patient} · donor {selected.donor} · {isLeftOut(selected, policy) ? "left out" : "matched"}
              </span>
            </div>
          ) : null}

          <hr className="hair" />
          <span className="micro">Left out per pool · patient-donor</span>
          {pairTypes.map((pair) => (
            <div className="pair-bar" key={pair[0]}>
              <span className="micro on">{pair[0]}</span>
              <span className="pair-track">
                <i
                  className={pair[0].startsWith("O-") && pair[0] !== "O-O" ? "red" : ""}
                  style={{ width: ((100 * pair[1]) / biggestPairCount).toFixed(1) + "%" }}
                ></i>
              </span>
              <b className="num">{pair[1].toFixed(1)}</b>
            </div>
          ))}
        </aside>
      </div>
    </>
  );
}
