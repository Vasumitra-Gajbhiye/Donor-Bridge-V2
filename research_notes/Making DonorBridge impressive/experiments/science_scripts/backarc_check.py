"""Check the 3-cycle-with-back-arc formulas by brute-force enumeration of arc outcomes."""
import itertools

def best_after_failures(arcs_ok, cycles):
    # cycles: list of (size, list_of_arcs); pick best set of vertex-disjoint surviving cycles
    # all cycles here share vertices among 3 pairs, so at most one cycle can run
    best = 0
    for size, needed, verts in cycles:
        if all(arcs_ok[a] for a in needed):
            best = max(best, size)
    return best

def expected(p, back_arcs):
    # pairs A,B,C ; main cycle A->B->C->A
    arcs = ["AB", "BC", "CA"] + back_arcs
    cycles = [(3, ["AB", "BC", "CA"], "ABC")]
    if "BA" in back_arcs: cycles.append((2, ["AB", "BA"], "AB"))
    if "CB" in back_arcs: cycles.append((2, ["BC", "CB"], "BC"))
    if "AC" in back_arcs: cycles.append((2, ["CA", "AC"], "CA"))
    if set(["BA", "CB", "AC"]).issubset(back_arcs):
        cycles.append((3, ["AC", "CB", "BA"], "ACB"))  # reverse 3-cycle
    total = 0.0
    for outcome in itertools.product([True, False], repeat=len(arcs)):
        ok = dict(zip(arcs, outcome))
        prob = 1.0
        for a in arcs:
            prob *= p if ok[a] else (1 - p)
        total += prob * best_after_failures(ok, cycles)
    return total

for p in [1.0, 0.9, 0.85, 0.82, 0.8, 0.75, 0.7, 2/3, 0.6, 0.5]:
    e0 = expected(p, [])
    e1 = expected(p, ["BA"])
    e2 = expected(p, ["BA", "CB"])
    e3 = expected(p, ["BA", "CB", "AC"])
    f1 = 3*p**3 + 2*p**2 - 2*p**4
    f2 = 3*p**3 + 4*p**2 - 6*p**4 + 2*p**5
    two = 2*p**2
    print(f"p={p:.3f} 2cyc={two:.4f} 3cyc0={e0:.4f} 3cyc1={e1:.4f} (formula {f1:.4f}) 3cyc2={e2:.4f} (formula {f2:.4f}) 3cyc3={e3:.4f}")
