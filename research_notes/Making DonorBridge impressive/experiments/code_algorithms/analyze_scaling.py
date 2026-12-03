import json, statistics, os
d = json.load(open(os.path.join(os.path.dirname(os.path.abspath(__file__)), "results", "scaling.json")))
def med(xs):
    xs = [x for x in xs if x is not None]
    return statistics.median(xs) if xs else float('nan')
sizes = sorted(set(r["n"] for r in d))
print("n | rings (median) | greedy ms | find_rings ms | ILP ms (median / max) | team Exact p=0.8 s (median; ok/5) | max | Exact p=1.0 s (median; ok/5)")
for n in sizes:
    g = [r for r in d if r["kind"]=="greedy" and r["n"]==n]
    i = [r for r in d if r["kind"]=="ilp" and r["n"]==n]
    f = [r for r in d if r["kind"]=="find_rings" and r["n"]==n]
    e = [r for r in d if r["kind"]=="team_exact" and r["n"]==n and r["p"]==0.8]
    e1 = [r for r in d if r["kind"]=="team_exact" and r["n"]==n and r["p"]==1.0]
    eo = [r["seconds"] for r in e if r["status"]=="ok"]
    e1o = [r["seconds"] for r in e1 if r["status"]=="ok"]
    rings = med([r["rings"] for r in g])
    print(f"{n} | {rings} | {med([r['seconds'] for r in g])*1000:.3f} | {med([r['seconds'] for r in f])*1000:.3f} | {med([r['seconds'] for r in i])*1000:.1f} / {max([r['seconds'] or -1 for r in i])*1000:.1f} | "
          + (f"{med(eo):.5f}; {len(eo)}/{len(e)}" if e else "not run") + " | " + (f"{max(eo):.4f}" if eo else "-") + " | " + (f"{med(e1o):.5f}; {len(e1o)}/{len(e1)}" if e1 else "not run")
          + "  statuses " + str(sorted(set(r['status'] for r in e))))
print()
print("Exact variants at p=0.8: median seconds (ok/5) and median nodes")
kinds = ["team_exact", "V1", "V2", "V3b", "V4", "V5"]
print("n | " + " | ".join(kinds))
for n in sizes:
    cells = []
    for k in kinds:
        rs = [r for r in d if r["kind"]==k and r["n"]==n and r["p"]==0.8]
        if not rs: cells.append("-"); continue
        ok = [r for r in rs if r["status"]=="ok"]
        nodes = [r.get("nodes") for r in ok if r.get("nodes") is not None]
        cells.append(f"{med([r['seconds'] for r in ok]) if ok else float('nan'):.4f}s ({len(ok)}/5) nodes {med(nodes) if nodes else '-'}")
    print(f"{n} | " + " | ".join(cells))
print()
print("Per-seed detail for n in (25, 30, 40) p=0.8: seconds by kind")
for n in (20, 25, 30, 40):
    for seed in range(5):
        row = []
        for k in kinds:
            rs = [r for r in d if r["kind"]==k and r["n"]==n and r["p"]==0.8 and r["seed"]==seed]
            if rs:
                r = rs[0]
                row.append(f"{k}={r['seconds']:.3f}" if r["status"]=="ok" else f"{k}={r['status']}")
        rings = [r["rings"] for r in d if r["kind"]=="greedy" and r["n"]==n and r["seed"]==seed][0]
        print(n, seed, rings, " ".join(row))
print()
print("team exact nodes / prunes / clash skips at p=0.8")
for n in sizes:
    rs = [r for r in d if r["kind"]=="team_exact" and r["n"]==n and r["p"]==0.8 and r.get("nodes")]
    if rs:
        print(n, "median nodes", med([r["nodes"] for r in rs]), "median bound prunes", med([r["bound_prunes"] for r in rs]), "median clash skips", med([r["clash_skips"] for r in rs]), "median bound calls", med([r["bound_calls"] for r in rs]), "max nodes", max(r["nodes"] for r in rs))
