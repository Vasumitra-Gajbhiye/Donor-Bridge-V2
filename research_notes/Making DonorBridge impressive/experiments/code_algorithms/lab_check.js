const K = require("/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/kidney.js");
const ref = require(__dirname + "/results/lab24_reference.json");
let checked = 0, wrong = 0, unproven = 0, worst = 0;
for (const e of ref) {
  const rings = K.findRings(K.makePool(24, e.seed), 3);
  for (const p of [1.0, 0.7, 0.5, 0.3]) {
    const t = Date.now();
    const limit = p === 1.0 ? 500 : 500;
    const r = K.fastExactSolve(rings, p, limit);
    worst = Math.max(worst, Date.now() - t);
    checked++;
    if (!r.proven) unproven++;
    if (Math.abs(r.value - e[p === 1.0 ? "1.0" : String(p)]) > 1e-9) wrong++;
  }
}
console.log({checked, wrong, unproven, worst_ms: worst});
