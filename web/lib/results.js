// results.js: the numbers that Python worked out (web/export_results.py -> data/results.json).
//
// The sweep (100 families x 20 pools) needs the ILP solver, which only runs in Python,
// so the page shows these saved numbers instead of working them out itself.

import RESULTS from "@/data/results.json";

export default RESULTS;

export const sweepRows = RESULTS.sweep.rows;

// The p where three-way stops adding 5% or more (null if it never stops).
export const crossover = RESULTS.sweep.crossover === null ? null : Number(RESULTS.sweep.crossover);

// "0.82", or a dash when there is no crossover.
export function crossoverText() {
  if (crossover === null) {
    return "—";
  }
  return crossover.toFixed(2);
}

// The gain (by expected, in %) at any p, even one between the tested values (say 0.83).
// It draws a straight line between the two tested p values either side of it.
export function gainAt(p) {
  const first = sweepRows[0];
  const last = sweepRows[sweepRows.length - 1];
  if (p >= Number(first.p)) {
    return Number(first.gain_by_expected);
  }
  if (p <= Number(last.p)) {
    return Number(last.gain_by_expected);
  }
  for (let i = 0; i < sweepRows.length - 1; i++) {
    const higher = sweepRows[i];
    const lower = sweepRows[i + 1];
    if (p <= Number(higher.p) && p >= Number(lower.p)) {
      const part = (p - Number(lower.p)) / (Number(higher.p) - Number(lower.p));
      return Number(lower.gain_by_expected) + (Number(higher.gain_by_expected) - Number(lower.gain_by_expected)) * part;
    }
  }
  return Number(last.gain_by_expected);
}

// Same idea as find_crossover in sweep.py: the first p where row[key] drops under the threshold,
// found by drawing a straight line between the two rows either side of it.
export function pBelow(key, threshold) {
  for (let i = 0; i < sweepRows.length; i++) {
    if (Number(sweepRows[i][key]) < threshold) {
      if (i === 0) {
        return Number(sweepRows[i].p);
      }
      const before = sweepRows[i - 1];
      const after = sweepRows[i];
      const part = (threshold - after[key]) / (before[key] - after[key]);
      return Number(after.p) + (Number(before.p) - Number(after.p)) * part;
    }
  }
  return null;
}
