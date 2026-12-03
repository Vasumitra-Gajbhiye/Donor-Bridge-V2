import os, sys, cProfile, pstats, io, time
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exp_common as E
for n, seed in ((25, 0), (25, 1), (25, 2), (25, 3), (25, 4)):
    pool = E.make_pool(n, seed); rings = E.find_rings(pool, 3)
    pr = cProfile.Profile()
    t = time.perf_counter()
    pr.enable(); E.ExactSolver().solve(list(rings), 0.8); pr.disable()
    total = time.perf_counter() - t
    st = pstats.Stats(pr)
    data = {}
    for (fname, line, func), (cc, nc, tt, ct, callers) in st.stats.items():
        data[func] = data.get(func, 0) + tt
    tot = sum(data.values())
    top = sorted(data.items(), key=lambda kv: -kv[1])[:4]
    print(n, seed, len(rings), "rings; total (profiled) %.3f s; self-time shares:" % total, ", ".join(f"{k} {v/tot*100:.0f}%" for k, v in top))
