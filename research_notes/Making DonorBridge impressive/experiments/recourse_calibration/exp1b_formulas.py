"""Check the back-arc formulas by brute-force enumeration of all arc outcomes, and print value tables."""
import itertools, sys
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration")
from common import three_ring_value_with_recourse

def brute(b, p):
    # ring arcs e1=a->b, e2=b->c, e3=c->a; back arcs f1=b->a (pairs with e1), f2=c->b (e2), f3=a->c (e3)
    total = 0.0
    for outcome in itertools.product([0, 1], repeat=3 + b):
        prob = 1.0
        for x in outcome:
            prob *= p if x else (1 - p)
        e = outcome[:3]; f = outcome[3:]
        if all(e):
            total += prob * 3
        elif any(e[i] and f[i] for i in range(b)):
            total += prob * 2
    return total

worst = 0
for b in range(4):
    for p in [0.3, 0.5, 0.66, 0.8, 0.9, 1.0]:
        worst = max(worst, abs(brute(b, p) - three_ring_value_with_recourse(b, p)))
print("max |formula - brute force| =", worst)
print("| p | 2-cycle 2p^2 | 3-cycle, 0 back-arcs | 1 back-arc | 2 back-arcs | 3 back-arcs |")
for p in [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]:
    print(f"| {p} | {2*p*p:.3f} | " + " | ".join(f"{three_ring_value_with_recourse(b, p):.3f}" for b in range(4)) + " |")
print("per family:")
for p in [1.0, 0.9, 0.8, 0.7, 0.6, 0.5]:
    print(f"| {p} | {p*p:.3f} | " + " | ".join(f"{three_ring_value_with_recourse(b, p)/3:.3f}" for b in range(4)) + " |")
# per-family break-even vs 2-cycle
for b in range(4):
    lo = None
    for i in range(1, 1000):
        p = i / 1000
        if three_ring_value_with_recourse(b, p) / 3 >= p * p - 1e-12:
            lo = p; break
    print(f"{b} back-arcs: 3-ring beats a 2-cycle per family for p >= {lo}")
