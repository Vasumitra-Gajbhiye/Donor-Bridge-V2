"""How much does the 'picked by count' line depend on the ILP's tie-breaking?
For each main.py pool (100 families, seeds 0-19): find the max count C*, then among plans with
count C*, find the fewest and the most 3-way rings. Score both at each p (and the team's ILP pick)."""
import os, sys, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exp_common as E
import pulp

def solve_lex(rings, count_needed, sense):
    prob = pulp.LpProblem("lex", sense)
    xs = [pulp.LpVariable(f"r{k}", cat="Binary") for k in range(len(rings))]
    prob += pulp.lpSum(xs[k] for k in range(len(rings)) if len(rings[k]) == 3)
    prob += pulp.lpSum(len(rings[k]) * xs[k] for k in range(len(rings))) >= count_needed
    by = {}
    for k in range(len(rings)):
        for f in rings[k]:
            by.setdefault(f, []).append(xs[k])
    for f in by:
        prob += pulp.lpSum(by[f]) <= 1
    prob.solve(pulp.HiGHS(msg=False))
    return [rings[k] for k in range(len(rings)) if xs[k].value() > 0.5]

P = [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]
tot = {key: {p: 0.0 for p in P} for key in ("team", "fewest3", "most3", "two")}
t0 = time.time()
for seed in range(20):
    rings = E.find_rings(E.make_pool(100, seed), 3)
    team = E.IlpSolver().solve(list(rings), 1.0)
    c = E.plan_value(team, 1.0)
    few = solve_lex(rings, c - 1e-6, pulp.LpMinimize)
    most = solve_lex(rings, c - 1e-6, pulp.LpMaximize)
    two = E.IlpSolver().solve([r for r in rings if len(r) == 2], 1.0)
    assert abs(E.plan_value(few, 1.0) - c) < 1e-6 and abs(E.plan_value(most, 1.0) - c) < 1e-6
    for p in P:
        tot["team"][p] += E.plan_value(team, p); tot["fewest3"][p] += E.plan_value(few, p)
        tot["most3"][p] += E.plan_value(most, p); tot["two"][p] += E.plan_value(two, p)
print(f"done in {time.time() - t0:.0f} s")
print("p   | gain_by_count % with: team ILP pick | fewest 3-rings | most 3-rings")
for p in P:
    two = tot["two"][p]
    print(f"{p:.1f} | {(tot['team'][p] - two) / two * 100:7.2f} | {(tot['fewest3'][p] - two) / two * 100:7.2f} | {(tot['most3'][p] - two) / two * 100:7.2f}")
