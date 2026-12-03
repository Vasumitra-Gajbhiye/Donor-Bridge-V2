// Compare web/kidney.js with the Python reference dump.
const K = require("/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/web/kidney.js");
const ref = require(__dirname + "/results/python_reference.json");
let pools = 0, poolMismatch = 0, ringMismatch = 0, greedyMismatch = 0, exactMismatch = 0, fastMismatch = 0, fastUnproven = 0;
const fastTimes = [];
for (const e of ref) {
  pools++;
  const pool = K.makePool(e.n, e.seed);
  const fams = pool.families.map(f => [f.id, f.patient, f.donor]);
  const arrows = pool.arrows.map(a => a.slice()).sort((x, y) => x[0] - y[0] || x[1] - y[1]);
  if (JSON.stringify(fams) !== JSON.stringify(e.families) || JSON.stringify(arrows) !== JSON.stringify(e.arrows)) poolMismatch++;
  const rings = K.findRings(pool, 3);
  if (JSON.stringify(rings) !== JSON.stringify(e.rings)) ringMismatch++;
  for (const p of [1.0, 0.8, 0.6]) {
    const key = p === 1.0 ? "1.0" : String(p);
    const g = K.greedySolve(rings, p);
    if (JSON.stringify(g) !== JSON.stringify(e["greedy_" + key])) greedyMismatch++;
    if (e["exact_" + key] !== undefined) {
      const x = K.planValue(K.exactSolve(rings, p), p);
      if (Math.abs(x - e["exact_" + key]) > 1e-9) exactMismatch++;
    }
    if (e["ilp_" + key] !== undefined) {
      const t = Date.now();
      const f = K.fastExactSolve(rings, p, 5000);
      fastTimes.push([e.n, Date.now() - t]);
      if (!f.proven) fastUnproven++;
      if (Math.abs(f.value - e["ilp_" + key]) > 1e-9) fastMismatch++;
    }
  }
}
const by = {};
for (const [n, ms] of fastTimes) { (by[n] = by[n] || []).push(ms); }
console.log({pools, poolMismatch, ringMismatch, greedyMismatch, exactMismatch, fastMismatch, fastUnproven});
for (const n in by) { const a = by[n].sort((x, y) => x - y); console.log("fastExactSolve n=" + n + " median ms " + a[Math.floor(a.length / 2)] + " max ms " + a[a.length - 1]); }
