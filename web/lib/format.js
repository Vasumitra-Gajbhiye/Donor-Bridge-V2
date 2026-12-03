// format.js: small helpers for turning numbers and plans into text.

// 2.5 -> "+2.5", -1 -> "−1.0", 0 -> "±0.0"
export function signed(x, decimals) {
  let sign = "±";
  if (x > 0) {
    sign = "+";
  } else if (x < 0) {
    sign = "−";
  }
  return sign + Math.abs(x).toFixed(decimals);
}

// [[1, 4], [2, 5, 3]] -> "(1 4)  (2 5 3)"
export function planText(plan) {
  if (plan.length === 0) {
    return "No rings";
  }
  const parts = [];
  for (const ring of plan) {
    parts.push("(" + ring.join(" ") + ")");
  }
  return parts.join("  ");
}

// True if two plans (or two rings) hold exactly the same families in the same order.
export function samePlan(a, b) {
  return JSON.stringify(a) === JSON.stringify(b);
}

// True if `ring` is one of the rings in `plan`.
export function ringInPlan(plan, ring) {
  for (const other of plan) {
    if (samePlan(other, ring)) {
      return true;
    }
  }
  return false;
}
