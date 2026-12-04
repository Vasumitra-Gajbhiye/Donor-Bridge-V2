"use client";

// BloodGroupPanel.jsx: the graphic in the "blood groups" section of the Problem statement page.
//
// Top half: a 4 x 4 grid. Each row is a donor's blood group, each column is a patient's.
//   A filled square means "this donor's kidney fits this patient". A red cross means it does not.
//   Pick a donor blood group with the switch, and its row lights up.
// Bottom half: two bars from our own made-up groups of families (data/results.json):
//   how many patients are blood group O, and how many donors are. That gap is the whole problem.

import { useState } from "react";
import RESULTS from "@/lib/results";
import SegmentedSwitch from "@/components/SegmentedSwitch";

// The same rule as GIVES_TO in kidney_swap/pool.py: which patients each donor blood group can give to.
const GIVES_TO = {
  O: ["O", "A", "B", "AB"],
  A: ["A", "AB"],
  B: ["B", "AB"],
  AB: ["AB"]
};

const BLOOD_GROUPS = ["O", "A", "B", "AB"];

const DONOR_OPTIONS = [
  { value: "O", label: "O" },
  { value: "A", label: "A" },
  { value: "B", label: "B" },
  { value: "AB", label: "AB" }
];

// One plain sentence for each donor blood group, shown under the grid.
const DONOR_SENTENCES = {
  O: "An O donor fits every patient. Everyone wants an O donor.",
  A: "An A donor fits only A and AB patients.",
  B: "A B donor fits only B and AB patients.",
  AB: "An AB donor fits only AB patients. Almost nobody can use this kidney."
};

// Sizes for the grid drawing (in the SVG's own units).
const CELL_SIZE = 64;
const CELL_GAP = 10;
const GRID_LEFT = 84;
const GRID_TOP = 70;

export default function BloodGroupPanel() {
  const [donorBlood, setDonorBlood] = useState("O");

  // Our groups of families: on average, how many patients and donors are blood group O.
  const leftOut = RESULTS.left_out;
  const familiesPerGroup = Math.round(leftOut.families);
  const oPatients = Math.round(leftOut.o_patients);
  const oDonors = Math.round(leftOut.o_donors);

  return (
    <div className="panel glass fx" style={{ "--i": 1 }}>
      <span className="micro">Donor&apos;s blood group</span>
      <SegmentedSwitch id="problem-blood" label="Donor's blood group" options={DONOR_OPTIONS} value={donorBlood} onChange={setDonorBlood} />

      <BloodGroupGrid chosenDonor={donorBlood} />
      <p className="bench-note">{DONOR_SENTENCES[donorBlood]}</p>

      <hr className="hair" />
      <span className="micro">In our groups of {familiesPerGroup} families, on average</span>
      <OBar label="Patients who are O (need an O donor)" count={oPatients} total={familiesPerGroup} red={true} />
      <OBar label="Donors who are O" count={oDonors} total={familiesPerGroup} red={false} />
    </div>
  );
}

// The 4 x 4 grid: donors down the left side, patients across the top.
function BloodGroupGrid({ chosenDonor }) {
  const cells = [];
  for (let row = 0; row < BLOOD_GROUPS.length; row = row + 1) {
    const donor = BLOOD_GROUPS[row];
    for (let column = 0; column < BLOOD_GROUPS.length; column = column + 1) {
      const patient = BLOOD_GROUPS[column];
      const fits = GIVES_TO[donor].includes(patient);
      const isChosenRow = donor === chosenDonor;
      cells.push(
        <GridCell
          key={donor + "-" + patient}
          x={GRID_LEFT + column * (CELL_SIZE + CELL_GAP)}
          y={GRID_TOP + row * (CELL_SIZE + CELL_GAP)}
          fits={fits}
          isChosenRow={isChosenRow}
        />
      );
    }
  }

  // The blood group names along the top (patients) and down the left side (donors).
  const columnNames = [];
  const rowNames = [];
  for (let index = 0; index < BLOOD_GROUPS.length; index = index + 1) {
    const group = BLOOD_GROUPS[index];
    const middleOfColumn = GRID_LEFT + index * (CELL_SIZE + CELL_GAP) + CELL_SIZE / 2;
    const middleOfRow = GRID_TOP + index * (CELL_SIZE + CELL_GAP) + CELL_SIZE / 2;
    columnNames.push(
      <text key={"column-" + group} className="bg-group" x={middleOfColumn} y={GRID_TOP - 18}>{group}</text>
    );
    let rowNameClass = "bg-group";
    if (group === chosenDonor) {
      rowNameClass = "bg-group on";
    }
    rowNames.push(
      <text key={"row-" + group} className={rowNameClass} x={GRID_LEFT - 30} y={middleOfRow}>{group}</text>
    );
  }

  const gridWidth = BLOOD_GROUPS.length * CELL_SIZE + (BLOOD_GROUPS.length - 1) * CELL_GAP;

  return (
    <svg className="bg-svg" viewBox="0 0 390 365" role="img" aria-label="Which donor blood groups fit which patient blood groups">
      <text className="label" x={GRID_LEFT + gridWidth / 2} y="18">PATIENT →</text>
      <text className="label" x="16" y={GRID_TOP + gridWidth / 2} transform={"rotate(-90 16 " + (GRID_TOP + gridWidth / 2) + ")"}>
        ← DONOR
      </text>
      {columnNames}
      {rowNames}
      {cells}
    </svg>
  );
}

// One square of the grid: filled if the kidney fits, a red cross if it does not.
// Squares outside the chosen donor's row are dimmed.
function GridCell({ x, y, fits, isChosenRow }) {
  let groupClass = "bg-cell";
  if (isChosenRow) {
    groupClass = "bg-cell on";
  }

  if (fits) {
    return (
      <g className={groupClass}>
        <rect className="bg-fits" x={x} y={y} width={CELL_SIZE} height={CELL_SIZE} />
      </g>
    );
  }

  // A small red cross in the middle of an empty square.
  const middleX = x + CELL_SIZE / 2;
  const middleY = y + CELL_SIZE / 2;
  const arm = 9;
  const cross =
    "M" + (middleX - arm) + " " + (middleY - arm) + " L" + (middleX + arm) + " " + (middleY + arm) +
    " M" + (middleX + arm) + " " + (middleY - arm) + " L" + (middleX - arm) + " " + (middleY + arm);
  return (
    <g className={groupClass}>
      <rect className="bg-empty" x={x} y={y} width={CELL_SIZE} height={CELL_SIZE} />
      <path className="bg-no" d={cross} />
    </g>
  );
}

// One bar: "count out of total", with the count written on the right.
function OBar({ label, count, total, red }) {
  const widthPercent = (count / total) * 100;
  let barClass = "bg-bar";
  if (red) {
    barClass = "bg-bar red";
  }
  return (
    <div className="bg-bar-row">
      <span className="micro on">{label}</span>
      <b className="num">{count}</b>
      <div className={barClass}>
        <i style={{ width: widthPercent + "%" }}></i>
      </div>
    </div>
  );
}
