"""Per-pool analysis used by the closed-form sweeps (current model, tissue sweep, Saidman).

For one pool and a grid of p values it returns, per p, the expected transplants of:
  two          2-way only (max-cardinality 2-cycle plan; p-free because every 2-cycle is worth 2p^2)
  count        3-way plan picked by count (p = 1), scored k p^k
  exp          3-way plan picked by k p^k at this p, scored k p^k       (the repo's headline)
  exp_rec      the same plan, scored WITH embedded-2-cycle recourse      (old optimiser, recourse happens anyway)
  rec          3-way plan picked AND scored with recourse values         (recourse-aware optimiser)
  count_rec    count plan scored with recourse
  uk_kpk/uk_rec  UK-style lexicographic plan (Manlove & O'Malley Def. 1), scored both ways
plus back-arc statistics of all 3-cycles and of the 3-cycles each plan picks.
"""

from common import (find_rings, ring_value, plan_value, back_arcs_of, recourse_value,
                    plan_value_recourse, fast_solve, solve_kpk, solve_recourse, solve_uk_style)


def back_arc_histogram(rings, arrows):
    hist = [0, 0, 0, 0]
    for r in rings:
        if len(r) == 3:
            hist[len(back_arcs_of(r, arrows))] += 1
    return hist


def analyse_pool(pool, p_grid):
    arrows = pool.arrows
    rings = find_rings(pool, 3)
    two_rings = [r for r in rings if len(r) == 2]
    out = {
        "families": len(pool.families),
        "arcs": len(arrows),
        "n2": len(two_rings),
        "n3": len(rings) - len(two_rings),
        "all3_hist": back_arc_histogram(rings, arrows),
    }
    two_plan = solve_kpk(two_rings, 1.0)
    count_plan = solve_kpk(rings, 1.0)
    uk_plan = solve_uk_style(rings, arrows)
    out["two_pairs"] = 2 * len(two_plan)
    out["count_size"] = sum(len(r) for r in count_plan)
    out["count_hist"] = back_arc_histogram(count_plan, arrows)
    out["uk_size"] = sum(len(r) for r in uk_plan)
    out["uk_hist"] = back_arc_histogram(uk_plan, arrows)
    per_p = {}
    for p in p_grid:
        exp_plan = solve_kpk(rings, p)
        rec_plan = solve_recourse(rings, p, arrows)
        per_p[p] = {
            "two": plan_value(two_plan, p),
            "count": plan_value(count_plan, p),
            "exp": plan_value(exp_plan, p),
            "exp_rec": plan_value_recourse(exp_plan, p, arrows),
            "rec": plan_value_recourse(rec_plan, p, arrows),
            "count_rec": plan_value_recourse(count_plan, p, arrows),
            "uk_kpk": plan_value(uk_plan, p),
            "uk_rec": plan_value_recourse(uk_plan, p, arrows),
            "exp_hist": back_arc_histogram(exp_plan, arrows),
            "rec_hist": back_arc_histogram(rec_plan, arrows),
            "exp_n3": sum(1 for r in exp_plan if len(r) == 3),
            "rec_n3": sum(1 for r in rec_plan if len(r) == 3),
        }
    out["per_p"] = per_p
    return out


POLICIES = ["two", "count", "exp", "exp_rec", "rec", "count_rec", "uk_kpk", "uk_rec"]


def aggregate(results, p_grid):
    """Average over pools. Returns dict with means and summed histograms."""
    n = len(results)
    agg = {"pools": n}
    for key in ["families", "arcs", "n2", "n3", "two_pairs", "count_size", "uk_size"]:
        agg[key] = sum(r[key] for r in results) / n
    for key in ["all3_hist", "count_hist", "uk_hist"]:
        h = [0, 0, 0, 0]
        for r in results:
            for b in range(4):
                h[b] += r[key][b]
        agg[key] = h
    per_p = {}
    for p in p_grid:
        row = {}
        for pol in POLICIES:
            row[pol] = sum(r["per_p"][p][pol] for r in results) / n
        for key in ["exp_hist", "rec_hist"]:
            h = [0, 0, 0, 0]
            for r in results:
                for b in range(4):
                    h[b] += r["per_p"][p][key][b]
            row[key] = h
        row["exp_n3"] = sum(r["per_p"][p]["exp_n3"] for r in results) / n
        row["rec_n3"] = sum(r["per_p"][p]["rec_n3"] for r in results) / n
        per_p[p] = row
    agg["per_p"] = per_p
    return agg
