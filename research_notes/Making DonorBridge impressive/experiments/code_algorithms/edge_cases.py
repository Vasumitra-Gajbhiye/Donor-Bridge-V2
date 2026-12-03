"""Edge cases on the team's real code (no changes)."""
import os, sys, traceback, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
os.environ["MPLBACKEND"] = "Agg"
import exp_common as E
from sweep import run_sweep, find_crossover

def attempt(label, fn):
    try:
        out = fn()
        print(f"OK    {label}: {out}")
    except Exception as e:
        print(f"ERROR {label}: {type(e).__name__}: {str(e)[:120]}")

solvers = [("greedy", E.GreedySolver()), ("exact", E.ExactSolver()), ("ilp", E.IlpSolver())]
# n = 0
attempt("make_pool(0, 1)", lambda: (len(E.make_pool(0, 1).families), len(E.make_pool(0, 1).arrows)))
attempt("find_rings(empty pool, 3)", lambda: E.find_rings(E.make_pool(0, 1), 3))
for name, s in solvers:
    attempt(f"{name}.solve([], 0.8)", lambda s=s: s.solve([], 0.8))
# n = 1
attempt("make_pool(1, 1) -> rings", lambda: E.find_rings(E.make_pool(1, 1), 3))
# negative n
attempt("make_pool(-1, 1)", lambda: E.make_pool(-1, 1))
# all-O pool: every patient O and every donor O, all arrows (dense)
fams = [E.Family(i, "O", "O") for i in range(1, 9)]
arrows = set((i, j) for i in range(1, 9) for j in range(1, 9) if i != j)
dense = E.Pool(fams, arrows)
r = E.find_rings(dense, 3)
attempt("all-O complete pool of 8: number of rings", lambda: len(r))
for name, s in solvers:
    attempt(f"{name} on all-O complete pool of 8, p=1.0 -> value", lambda s=s: E.plan_value(s.solve(list(r), 1.0), 1.0))
    attempt(f"{name} on all-O complete pool of 8, p=0.6 -> value", lambda s=s: E.plan_value(s.solve(list(r), 0.6), 0.6))
# O patients with A donors: nobody can give to anybody's patient -> no arrows -> no rings
fams2 = [E.Family(i, "O", "A") for i in range(1, 6)]
arrows2 = set()
for a in fams2:
    for b in fams2:
        if a.id != b.id and E.can_give if False else None:
            pass
from pool import can_give
for a in fams2:
    for b in fams2:
        if a.id != b.id and can_give(a.donor_blood, b.patient_blood):
            arrows2.add((a.id, b.id))
attempt("O-patient/A-donor pool: arrows, rings", lambda: (len(arrows2), E.find_rings(E.Pool(fams2, arrows2), 3)))
# run_sweep edge cases
import pulp
attempt("run_sweep([], [1.0], ilp)", lambda: run_sweep([], [1.0], E.IlpSolver()))
attempt("run_sweep([empty pool], [1.0, 0.8], ilp)", lambda: [round(x['gain_by_expected'], 2) for x in run_sweep([E.make_pool(0, 1)], [1.0, 0.8], E.IlpSolver())])
attempt("find_crossover([])", lambda: find_crossover([]))
attempt("find_crossover(rows in ascending p order)", lambda: find_crossover([{"p": 0.7, "gain_by_expected": 3.5}, {"p": 0.8, "gain_by_expected": 9.3}]))
# p edge values
rings6 = [(1, 4), (2, 3), (2, 4), (3, 5), (2, 3, 4), (2, 5, 3), (2, 5, 4)]
for name, s in solvers:
    attempt(f"{name} at p=0 on 6-family rings", lambda s=s: s.solve(list(rings6), 0.0))
# ExactSolver on 100 families
pool100 = E.make_pool(100, 0)
r100 = E.find_rings(pool100, 3)
t = time.perf_counter()
attempt(f"ExactSolver on make_pool(100, 0) with {len(r100)} rings (recursion limit {sys.getrecursionlimit()})", lambda: len(E.ExactSolver().solve(list(r100), 0.8)))
print("  time until error:", round(time.perf_counter() - t, 4), "s")
# smallest pool size where the number of rings exceeds the recursion limit
for n in range(40, 80):
    cnt = []
    for seed in range(5):
        cnt.append(len(E.find_rings(E.make_pool(n, seed), 3)))
    if min(cnt) > 1000:
        print("first n where all 5 seeds have > 1000 rings:", n, cnt); break
# ILP status unchecked: what does pulp return on an empty constraint set? (all rings disjoint)
attempt("ilp on disjoint rings", lambda: E.IlpSolver().solve([(1, 2), (3, 4, 5)], 0.8))
