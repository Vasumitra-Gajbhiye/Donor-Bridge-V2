// Can the team's real Python (pool, rings, greedy, exact) + a highspy ILP run inside Pyodide?
import { loadPyodide } from "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/pyodide_pkg/node_modules/pyodide/pyodide.mjs";
import fs from "fs";
const REPO = "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2/kidney_swap/";
const HERE = "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/code_algorithms/";
let t = Date.now();
const py = await loadPyodide();
console.log("loadPyodide ms", Date.now() - t, "python", py.runPython("import sys; sys.version.split()[0]"));
py.FS.mkdir("/kidney");
for (const f of ["pool.py", "rings.py", "greedy.py", "exact.py"]) py.FS.writeFile("/kidney/" + f, fs.readFileSync(REPO + f, "utf8"));
py.FS.writeFile("/kidney/highspy_ilp.py", fs.readFileSync(HERE + "highspy_ilp.py", "utf8"));
const ref = JSON.parse(fs.readFileSync(HERE + "results/python_reference.json", "utf8"));
py.globals.set("ref_json", JSON.stringify(ref));
t = Date.now();
const out1 = py.runPython(`
import sys, json, time
sys.path.insert(0, "/kidney")
from pool import make_pool
from rings import find_rings, plan_value
from greedy import GreedySolver
from exact import ExactSolver
ref = json.loads(ref_json)
pool_bad = ring_bad = greedy_bad = exact_bad = 0
for e in ref:
    pool = make_pool(e["n"], e["seed"])
    fams = [[f.id, f.patient_blood, f.donor_blood] for f in pool.families]
    arrows = sorted([list(a) for a in pool.arrows])
    if fams != e["families"] or arrows != e["arrows"]: pool_bad += 1
    rings = find_rings(pool, 3)
    if [list(r) for r in rings] != e["rings"]: ring_bad += 1
    for p in (1.0, 0.8, 0.6):
        key = "1.0" if p == 1.0 else str(p)
        if [list(r) for r in GreedySolver().solve(list(rings), p)] != e["greedy_" + key]: greedy_bad += 1
        if ("exact_" + key) in e:
            if abs(plan_value(ExactSolver().solve(list(rings), p), p) - e["exact_" + key]) > 1e-9: exact_bad += 1
start = time.perf_counter(); r100 = find_rings(make_pool(100, 0), 3); fr = time.perf_counter() - start
json.dumps({"pools": len(ref), "pool_bad": pool_bad, "ring_bad": ring_bad, "greedy_bad": greedy_bad, "exact_bad": exact_bad, "find_rings_n100_s": fr, "rings_n100": len(r100)})
`);
console.log("pure-python part:", out1, "ms", Date.now() - t);
t = Date.now();
try {
  await py.loadPackage("highspy");
  console.log("loadPackage(highspy) ms", Date.now() - t);
  t = Date.now();
  const out2 = py.runPython(`
from highspy_ilp import ilp_with_highspy
import time
bad = 0; checked = 0; times = []
for e in ref:
    if e["n"] > 50: continue
    rings = [tuple(r) for r in e["rings"]]
    for p in (1.0, 0.8, 0.6):
        key = "1.0" if p == 1.0 else str(p)
        start = time.perf_counter(); v = plan_value(ilp_with_highspy(rings, p), p); times.append(time.perf_counter() - start)
        checked += 1
        if abs(v - e["ilp_" + key]) > 1e-9: bad += 1
r = find_rings(make_pool(100, 0), 3)
start = time.perf_counter(); v100 = plan_value(ilp_with_highspy(r, 0.8), 0.8); t100 = time.perf_counter() - start
json.dumps({"ilp_checked": checked, "ilp_bad": bad, "max_s_n50": max(times), "n100_value": v100, "n100_s": t100})
`);
  console.log("highspy ILP in Pyodide:", out2, "ms", Date.now() - t);
} catch (err) { console.log("highspy failed:", String(err).slice(0, 400)); }
t = Date.now();
try {
  await py.loadPackage("micropip");
  const mp = py.pyimport("micropip");
  await mp.install("pulp==2.9.0");
  console.log("micropip install pulp==2.9.0 ms", Date.now() - t);
  const out3 = py.runPython(`
import pulp
prob = pulp.LpProblem("t", pulp.LpMaximize)
x = pulp.LpVariable("x", cat="Binary"); y = pulp.LpVariable("y", cat="Binary")
prob += 2 * x + 3 * y
prob += x + y <= 1
msg = ""
try:
    prob.solve(pulp.HiGHS(msg=False)); msg = "HiGHS ok, x=%s y=%s" % (x.value(), y.value())
except Exception as e:
    msg = "HiGHS failed: %s: %s" % (type(e).__name__, str(e)[:200])
msg
`);
  console.log("pulp in Pyodide:", out3);
} catch (err) { console.log("pulp install/run failed:", String(err).slice(0, 400)); }
