"""Expected transplants per 100 families: small (hospital) pools vs large (national) pools, 2-way vs 3-way."""
import sys
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness")
import numpy as np
from analyze import load, e_matrix
ps = np.array([1.0, 0.9, 0.8, 0.7])
print("| n | pools | " + " | ".join(f"2-way p={p} | 3-way(exp) p={p}" for p in ps) + " |")
print("|---|---|" + "---|---|" * len(ps))
for n in [10, 20, 50, 100, 200, 400]:
    recs = load(f"n{n}*.jsonl") if n != 100 else load("n100_part*.jsonl")
    if not recs:
        continue
    E = e_matrix(recs, ps)
    M2 = np.array([r["M2"] for r in recs], dtype=float)
    cells = []
    for j, p in enumerate(ps):
        two = 2 * p * p * M2.mean() / n * 100
        three = 2 * p * p * E[:, j].mean() / n * 100
        cells.append(f"{two:.1f} | {three:.1f}")
    print(f"| {n} | {len(recs)} | " + " | ".join(cells) + " |")
