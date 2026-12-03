"""Turn the per-pool JSON lines into the tables used in the research notes.

usage: analyze.py            (reads out/*.jsonl, prints markdown tables)
"""
import glob
import json
import sys
from fractions import Fraction

import numpy as np

D = "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/robustness/out"
THRESH = 0.05
RNG = np.random.default_rng(12345)
B = 2000
P_FINE = np.round(np.arange(0.40, 1.00001, 0.0005), 4)
P_REPORT = [1.0, 0.95, 0.9, 0.85, 0.8, 0.75, 0.7, 0.667, 0.65, 0.6, 0.5]


def load(pattern, tissue=0.89):
    recs = []
    for path in sorted(glob.glob(D + "/" + pattern)):
        for line in open(path):
            r = json.loads(line)
            if abs(r["tissue"] - tissue) < 1e-9:
                recs.append(r)
    recs.sort(key=lambda r: r["seed"])
    # de-duplicate seeds (keep first)
    seen = set()
    out = []
    for r in recs:
        if r["seed"] not in seen:
            seen.add(r["seed"])
            out.append(r)
    return out


def e_matrix(recs, ps):
    """E[i, j] = max over hull points of N2 + 1.5 p_j N3 (value / (2 p^2))."""
    E = np.zeros((len(recs), len(ps)))
    for i, r in enumerate(recs):
        best = np.full(len(ps), -1.0)
        for (n2, n3) in r["hull"]:
            best = np.maximum(best, n2 + 1.5 * ps * n3)
        E[i] = best
    return E


def policy_counts(r):
    """(N2, N3) for each by-count policy."""
    t = r["Tstar"]
    if r.get("lite"):
        return {}
    out = {
        "lexi_more2": ((t - 3 * r["kmin"]) // 2, r["kmin"]),
        "lexi_more3": ((t - 3 * r["kmax"]) // 2, r["kmax"]),
        "two_first": (r["M2"], r["k_twofirst"]),
    }
    if "repo_count_N3" in r:
        out["repo_highs"] = (r["repo_count_N2"], r["repo_count_N3"])
    return out


def crossing(ps, gain, thr=THRESH):
    """Smallest p (scanning down from 1) where gain stays >= thr; linear interp on fine grid."""
    # gain is non-decreasing in p for the expected policy; find first index from the top below thr
    idx = len(ps) - 1
    if gain[idx] < thr:
        return float("nan")      # never reaches the threshold
    while idx > 0 and gain[idx - 1] >= thr:
        idx -= 1
    if idx == 0:
        return float(ps[0])
    p_lo, p_hi = ps[idx - 1], ps[idx]
    g_lo, g_hi = gain[idx - 1], gain[idx]
    return float(p_lo + (p_hi - p_lo) * (thr - g_lo) / (g_hi - g_lo))


def zero_cross_linear(n2, n3, m2):
    """p where (N2 + 1.5 p N3) = M2 (means). by-count gain is linear in p."""
    if n3 == 0:
        return float("nan")
    return (m2 - n2) / (1.5 * n3)


def mean_ci(x):
    x = np.asarray(x, dtype=float)
    m = x.mean()
    se = x.std(ddof=1) / np.sqrt(len(x)) if len(x) > 1 else float("nan")
    return m, m - 1.96 * se, m + 1.96 * se


def fmt_ci(t, d=2):
    return f"{t[0]:.{d}f} [{t[1]:.{d}f}, {t[2]:.{d}f}]"


def boot_index(n):
    return RNG.integers(0, n, size=(B, n))


def headline(recs, label):
    n = len(recs)
    ps = np.array(P_REPORT)
    E = e_matrix(recs, ps)
    M2 = np.array([r["M2"] for r in recs], dtype=float)
    pol = {}
    for r in recs:
        for k, v in policy_counts(r).items():
            pol.setdefault(k, []).append(v)
    print(f"\n### Headline table: {label}  (pools = {n}, seeds {recs[0]['seed']}..{recs[-1]['seed']})")
    print("Mean expected transplants per pool [95% CI = mean +/- 1.96 SE]; gains are ratio-of-means with bootstrap 95% CI (B=2000).")
    print("| p | 2-way | 3-way by count (repo HiGHS tie-break) | 3-way by count (ties -> more 2-way) | 3-way by count (ties -> more 3-way) | 3-way by expected | gain by expected | gain by count (repo) |")
    print("|---|---|---|---|---|---|---|---|")
    idx = boot_index(n)
    for j, p in enumerate(ps):
        two = 2 * p * p * M2
        exp_ = 2 * p * p * E[:, j]
        cols = []
        vals = {}
        for k in ["repo_highs", "lexi_more2", "lexi_more3"]:
            if k in pol:
                arr = np.array(pol[k], dtype=float)
                v = 2 * p * p * arr[:, 0] + 3 * p ** 3 * arr[:, 1]
                vals[k] = v
                cols.append(fmt_ci(mean_ci(v)))
            else:
                cols.append("n/a")
        g_exp = exp_.mean() / two.mean() - 1
        gb = exp_[idx].mean(axis=1) / two[idx].mean(axis=1) - 1
        g_exp_s = f"{100*g_exp:.2f}% [{100*np.percentile(gb,2.5):.2f}, {100*np.percentile(gb,97.5):.2f}]"
        if "repo_highs" in vals:
            v = vals["repo_highs"]
            g_c = v.mean() / two.mean() - 1
            gbc = v[idx].mean(axis=1) / two[idx].mean(axis=1) - 1
            g_c_s = f"{100*g_c:.2f}% [{100*np.percentile(gbc,2.5):.2f}, {100*np.percentile(gbc,97.5):.2f}]"
        else:
            g_c_s = "n/a"
        print(f"| {p:.3g} | {fmt_ci(mean_ci(two))} | {cols[0]} | {cols[1]} | {cols[2]} | {fmt_ci(mean_ci(exp_))} | {g_exp_s} | {g_c_s} |")


def pstar_summary(recs, label, show=True):
    n = len(recs)
    E = e_matrix(recs, P_FINE)
    M2 = np.array([r["M2"] for r in recs], dtype=float)
    gain = E.mean(axis=0) / M2.mean() - 1
    ps = crossing(P_FINE, gain)
    idx = boot_index(n)
    boots = []
    for b in range(B):
        g = E[idx[b]].mean(axis=0) / M2[idx[b]].mean() - 1
        boots.append(crossing(P_FINE, g))
    boots = np.array(boots)
    ok = boots[~np.isnan(boots)]
    mono = bool(np.all(np.diff(gain) >= -1e-12))
    g1 = gain[-1]
    closed = 2 / 3 + THRESH / (3 * g1) if g1 > 0 else float("nan")
    res = {"label": label, "pools": n, "pstar": ps, "lo": np.percentile(ok, 2.5) if len(ok) else float("nan"),
           "hi": np.percentile(ok, 97.5) if len(ok) else float("nan"), "never": int(np.isnan(boots).sum()),
           "gain1": g1, "closed": closed, "monotone": mono, "gain_curve": gain}
    if show:
        print(f"{label}: pools={n} p*={ps:.4f} bootstrap95=[{res['lo']:.4f},{res['hi']:.4f}] "
              f"boot-never={res['never']}/{B}  gain@1={100*g1:.2f}%  closed-form 2/3+0.05/(3*G1)={closed:.4f}  monotone={mono}")
    return res


def six_point_crossover(recs):
    """What the repo's find_crossover would report on the 6-point grid for these pools."""
    grid = np.array([1.0, 0.9, 0.8, 0.7, 0.6, 0.5])
    E = e_matrix(recs, grid)
    M2 = np.array([r["M2"] for r in recs], dtype=float)
    gain = 100 * (E.mean(axis=0) / M2.mean() - 1)
    for i in range(len(grid)):
        if gain[i] < 5.0:
            if i == 0:
                return grid[0]
            return grid[i] + (grid[i - 1] - grid[i]) * (5.0 - gain[i]) / (gain[i - 1] - gain[i])
    return float("nan")


def breakpoints(recs):
    """Distribution of the lam values where the expected-value optimum changes (p = lam / 1.5)."""
    counts = {}
    first = {}
    for r in recs:
        pts = sorted(r["hull"], key=lambda t: t[1])
        # walk the upper hull from lam = 0.6 upwards: optimal point changes at tie lambdas
        cur = None
        best_v = None
        # recompute the sequence of optimal points on a fine lam grid
        lams = np.linspace(0.6, 1.5, 9001)
        seq = []
        for lam in lams:
            b = max(pts, key=lambda t: (t[0] + lam * t[1], -t[1]))
            if not seq or seq[-1] != tuple(b):
                seq.append(tuple(b))
        for a, b2 in zip(seq[:-1], seq[1:]):
            lam_c = Fraction(a[0] - b2[0], b2[1] - a[1])
            key = str(lam_c)
            counts[key] = counts.get(key, 0) + 1
        # first lam at which a 3-cycle is used, relative to the 2-way optimum M2
        m2 = r["M2"]
        f = None
        for (n2, n3) in pts:
            if n3 > 0:
                lam = Fraction(m2 - n2, n3)
                if f is None or lam < f:
                    f = lam
        first[str(f)] = first.get(str(f), 0) + 1
    return counts, first


def pool_size_table(groups):
    print("\n### Pool size table")
    print("| n (families) | pools | mean 2-way transplants at p=1 (share of n) | mean 3-way transplants at p=1 (share of n) | any-length-ring ceiling (share) | blood-group-only ceiling (share) | gain at p=1 [95% CI] | p* exact [95% CI] | pools with gain@1 = 0 | runtime s/pool |")
    print("|---|---|---|---|---|---|---|---|---|---|")
    out = []
    for n, recs in groups:
        if not recs:
            continue
        res = pstar_summary(recs, f"n={n}", show=False)
        M2 = np.array([r["M2"] for r in recs], dtype=float)
        T = np.array([r["Tstar"] for r in recs], dtype=float)
        ca = np.array([r["ceiling_any_length"] for r in recs], dtype=float)
        cb = np.array([r["ceiling_blood_only"] for r in recs], dtype=float)
        idx = boot_index(len(recs))
        gb = T[idx].mean(axis=1) / (2 * M2[idx]).mean(axis=1) - 1
        zero = int(np.sum(T == 2 * M2))
        secs = np.mean([r["seconds"] for r in recs])
        print(f"| {n} | {len(recs)} | {2*M2.mean():.2f} ({2*M2.mean()/n:.1%}) | {T.mean():.2f} ({T.mean()/n:.1%}) | {ca.mean():.2f} ({ca.mean()/n:.1%}) | {cb.mean():.2f} ({cb.mean()/n:.1%}) | "
              f"{100*res['gain1']:.1f}% [{100*np.percentile(gb,2.5):.1f}, {100*np.percentile(gb,97.5):.1f}] | "
              f"{res['pstar']:.3f} [{res['lo']:.3f}, {res['hi']:.3f}] | {zero} ({zero/len(recs):.0%}) | {secs:.2f} |")
        out.append((n, res))
    return out


def per_pool_pstar(recs, label):
    """Each pool on its own ('one hospital'): its own p* and its own gain at p=1."""
    E = e_matrix(recs, P_FINE)
    vals = []
    g1s = []
    undefined = 0
    never = 0
    for i, r in enumerate(recs):
        if r["M2"] == 0:
            undefined += 1
            continue
        g = E[i] / r["M2"] - 1
        g1s.append(g[-1])
        c = crossing(P_FINE, g)
        if np.isnan(c):
            never += 1
        else:
            vals.append(c)
    vals = np.array(vals)
    g1s = np.array(g1s)
    q = np.percentile(vals, [10, 25, 50, 75, 90]) if len(vals) else [float("nan")] * 5
    print(f"| {label} | {len(recs)} | {undefined} | {np.mean(g1s)*100:.1f}% / {np.median(g1s)*100:.1f}% | {never} ({never/len(recs):.0%}) | "
          f"{q[0]:.3f} / {q[1]:.3f} / {q[2]:.3f} / {q[3]:.3f} / {q[4]:.3f} |")


def by_count_policies(recs, label):
    M2 = np.mean([r["M2"] for r in recs])
    T = np.mean([r["Tstar"] for r in recs])
    rows = []
    pol = {}
    for r in recs:
        for k, v in policy_counts(r).items():
            pol.setdefault(k, []).append(v)
    names = {"repo_highs": "repo IlpSolver at p=1 (HiGHS arbitrary tie)", "lexi_more2": "max transplants, then most 2-way swaps",
             "lexi_more3": "max transplants, then most 3-way rings", "two_first": "max 2-way swaps first, then add 3-ways (never break a swap)"}
    for k in ["repo_highs", "lexi_more2", "lexi_more3", "two_first"]:
        if k not in pol:
            continue
        arr = np.array(pol[k], dtype=float)
        n2, n3 = arr[:, 0].mean(), arr[:, 1].mean()
        p0 = zero_cross_linear(n2, n3, M2)
        gains = {}
        for p in [1.0, 0.9, 0.8, 0.7, 0.6]:
            gains[p] = 100 * ((n2 + 1.5 * p * n3) / M2 - 1)
        idx = boot_index(len(recs))
        n2b = arr[:, 0][idx].mean(axis=1)
        n3b = arr[:, 1][idx].mean(axis=1)
        m2b = np.array([r["M2"] for r in recs], dtype=float)[idx].mean(axis=1)
        with np.errstate(divide="ignore", invalid="ignore"):
            p0b = (m2b - n2b) / (1.5 * n3b)
        p0b = p0b[np.isfinite(p0b)]
        p0_ci = (np.percentile(p0b, 2.5), np.percentile(p0b, 97.5)) if len(p0b) else (float("nan"), float("nan"))
        print(f"| {label} | {names[k]} | {n2:.2f} | {n3:.2f} | {2*n2+3*n3:.2f} | "
              + " | ".join(f"{gains[p]:+.1f}%" for p in [1.0, 0.9, 0.8, 0.7, 0.6])
              + f" | {p0:.3f} [{p0_ci[0]:.3f}, {p0_ci[1]:.3f}] |")


RSU = {}
for t in ["O-A", "O-B", "O-AB", "A-AB", "B-AB"]:
    RSU[t] = "under-demanded"
for t in ["A-O", "B-O", "AB-O", "AB-A", "AB-B"]:
    RSU[t] = "over-demanded"
for t in ["O-O", "A-A", "B-B", "AB-AB"]:
    RSU[t] = "self-demanded"
for t in ["A-B", "B-A"]:
    RSU[t] = "reciprocally-demanded"


def who_is_left_out(recs, label):
    recs = [r for r in recs if "unmatched_types" in r]
    n = len(recs)
    labels = ["two_way", "exp_p1.0", "exp_p0.8", "exp_p0.7", "count_kmin", "count_kmax"]
    types = sorted(RSU.keys(), key=lambda t: (["under-demanded", "reciprocally-demanded", "self-demanded", "over-demanded"].index(RSU[t]), t))
    print(f"\n### Who is left out: {label} (pools = {n}); mean families per pool")
    print("| pair type (patient-donor) | RSU class | in pool | unmatched 2-way | unmatched 3-way p=1 | unmatched 3-way p=0.8 | unmatched 3-way p=0.7 | unmatched by-count (more 2-way) | unmatched by-count (more 3-way) |")
    print("|---|---|---|---|---|---|---|---|---|")
    tot = {k: 0.0 for k in ["pool"] + labels}
    cls_tot = {}
    for t in types:
        inpool = np.mean([r["types"].get(t, 0) for r in recs])
        cells = []
        for lab in labels:
            v = np.mean([r["unmatched_types"].get(lab, {}).get(t, 0) for r in recs])
            tot[lab] += v
            cells.append(f"{v:.2f}")
            cls_tot.setdefault((RSU[t], lab), 0.0)
            cls_tot[(RSU[t], lab)] += v
        tot["pool"] += inpool
        cls_tot.setdefault((RSU[t], "pool"), 0.0)
        cls_tot[(RSU[t], "pool")] += inpool
        print(f"| {t} | {RSU[t]} | {inpool:.2f} | " + " | ".join(cells) + " |")
    print(f"| **total** | | {tot['pool']:.2f} | " + " | ".join(f"{tot[l]:.2f}" for l in labels) + " |")
    print("\nBy RSU class:")
    print("| class | in pool | " + " | ".join(labels) + " |")
    print("|---|---|" + "---|" * len(labels))
    for c in ["under-demanded", "reciprocally-demanded", "self-demanded", "over-demanded"]:
        print(f"| {c} | {cls_tot[(c,'pool')]:.2f} | " + " | ".join(f"{cls_tot[(c,l)]:.2f}" for l in labels) + " |")
    # O-patient / non-O donor share of unmatched
    for lab in labels:
        o_non = np.sum([sum(v for t, v in r["unmatched_types"].get(lab, {}).items() if t.startswith("O-") and t != "O-O") for r in recs])
        allu = np.sum([sum(r["unmatched_types"].get(lab, {}).values()) for r in recs])
        o_pat = np.sum([sum(v for t, v in r["unmatched_types"].get(lab, {}).items() if t.startswith("O-")) for r in recs])
        print(f"{lab}: unmatched per pool {allu/n:.2f}; O-patient & non-O donor share {o_non/allu:.1%}; any O patient share {o_pat/allu:.1%}")
    # O donor scarcity
    o_pat = np.array([sum(v for t, v in r["types"].items() if t.startswith("O-")) for r in recs], dtype=float)
    o_don = np.array([sum(v for t, v in r["types"].items() if t.endswith("-O")) for r in recs], dtype=float)
    o_pat_un3 = np.array([sum(v for t, v in r["unmatched_types"]["exp_p1.0"].items() if t.startswith("O-")) for r in recs], dtype=float)
    o_pat_un2 = np.array([sum(v for t, v in r["unmatched_types"]["two_way"].items() if t.startswith("O-")) for r in recs], dtype=float)
    print(f"O patients per pool {o_pat.mean():.2f}; O donors per pool {o_don.mean():.2f}; "
          f"O patients matched 2-way {np.mean(o_pat-o_pat_un2):.2f}, 3-way p=1 {np.mean(o_pat-o_pat_un3):.2f}; "
          f"lower bound on unmatched O patients max(0, Opat-Odon) = {np.mean(np.maximum(0,o_pat-o_don)):.2f}")
    inside = np.array([r["three_cycles_inside_unmatched2"] for r in recs])
    k2f = np.array([r["k_twofirst"] for r in recs])
    with2 = np.array([r["three_cycles_with_2_unmatched"] for r in recs])
    print(f"pools where no 3-cycle lies wholly inside the 2-way-unmatched set: {np.sum(inside==0)}/{n}; "
          f"pools where some max 2-way plan can take an extra 3-cycle without breaking a swap (k_twofirst>0): {np.sum(k2f>0)}/{n}; "
          f"mean # 3-cycles with exactly 2 unmatched families: {with2.mean():.1f}")
    T = np.array([r["Tstar"] for r in recs]); ca = np.array([r["ceiling_any_length"] for r in recs]); cb = np.array([r["ceiling_blood_only"] for r in recs])
    M2 = np.array([r["M2"] for r in recs])
    print(f"3-way p=1 reaches the any-length ceiling in {np.sum(T==ca)}/{n} pools and the blood-only ceiling in {np.sum(T==cb)}/{n}; "
          f"2-way reaches blood-only ceiling in {np.sum(2*M2==cb)}/{n}. Mean gap 2-way->blood ceiling {np.mean(cb-2*M2):.2f}, 3-way->blood ceiling {np.mean(cb-T):.2f}")
    back = np.array([r.get("exp_p1_three_with_backarc", 0) for r in recs])
    n3p1 = []
    for r in recs:
        b = max(r["hull"], key=lambda t: (t[0] + 1.5 * t[1], -t[1]))
        n3p1.append(b[1])
    print(f"3-cycles in p=1 expected plan that contain a back-arc (embedded 2-way): {back.sum()} of solver-chosen plans' 3-cycles (mean {back.mean():.2f} per pool)")


if __name__ == "__main__":
    which = sys.argv[1] if len(sys.argv) > 1 else "all"
    rec100 = load("n100_part*.jsonl")
    if which in ("all", "a"):
        print("## (a) Uncertainty")
        first20 = [r for r in rec100 if r["seed"] < 20]
        headline(first20, "n=100, seeds 0-19 (the saved headline pools), exact engine")
        res20 = pstar_summary(first20, "seeds 0-19")
        print("6-point-grid find_crossover on seeds 0-19:", six_point_crossover(first20))
        first200 = [r for r in rec100 if r["seed"] < 200]
        headline(first200, "n=100, seeds 0-199")
        pstar_summary(first200, "seeds 0-199")
        headline(rec100, f"n=100, all {len(rec100)} pools")
        pstar_summary(rec100, f"all {len(rec100)} pools")
        # disjoint batches of 20
        batch_p = []
        batch_six = []
        batch_g1 = []
        for b in range(len(rec100) // 20):
            batch = rec100[b * 20:(b + 1) * 20]
            r = pstar_summary(batch, f"batch {b}", show=False)
            batch_p.append(r["pstar"])
            batch_six.append(six_point_crossover(batch))
            batch_g1.append(r["gain1"])
        batch_p = np.array(batch_p); batch_six = np.array(batch_six)
        print(f"\n{len(batch_p)} disjoint batches of 20 pools: exact p* min {np.nanmin(batch_p):.4f} max {np.nanmax(batch_p):.4f} "
              f"mean {np.nanmean(batch_p):.4f} sd {np.nanstd(batch_p, ddof=1):.4f}; gain@1 min {100*min(batch_g1):.2f}% max {100*max(batch_g1):.2f}%")
        print(f"6-point find_crossover minus exact p*: max abs diff {np.nanmax(np.abs(batch_six-batch_p)):.6f}")
        counts, first = breakpoints(rec100)
        tot = sum(counts.values())
        print("\nHull breakpoints (lam = 1.5p where the best (N2,N3) changes), over all pools:")
        for k, v in sorted(counts.items(), key=lambda kv: -kv[1]):
            print(f"  lam={k} (p={float(Fraction(k))/1.5:.4f}): {v} ({v/tot:.1%})")
        print("First lam at which a 3-cycle beats the 2-way optimum, per pool:")
        for k, v in sorted(first.items(), key=lambda kv: -kv[1]):
            if k == "None":
                print(f"  never (no 3-cycle in any hull point): {v}")
            else:
                print(f"  lam={k} (p={float(Fraction(k))/1.5:.4f}): {v} pools")
    if which in ("all", "b"):
        print("\n## (b) Pool size")
        groups = []
        for n in [10, 20, 50, 100, 200, 400]:
            if n == 100:
                groups.append((n, rec100))
            else:
                groups.append((n, load(f"n{n}*.jsonl")))
        pool_size_table(groups)
        print("\nPer-pool ('one hospital on its own') p*: each pool's own gain curve")
        print("| n | pools | pools with 0 two-way swaps (gain undefined) | gain@1 mean / median | pools never reaching 5% | per-pool p* 10th / 25th / 50th / 75th / 90th pct (pools that reach 5%) |")
        print("|---|---|---|---|---|---|")
        for n, recs in groups:
            if recs:
                per_pool_pstar(recs, f"n={n}")
        print("\nBy-count policies vs pool size")
        print("| pools | by-count policy | mean N2 | mean N3 | transplants @1 | gain@1 | @0.9 | @0.8 | @0.7 | @0.6 | p where by-count = 2-way [95% CI] |")
        print("|---|---|---|---|---|---|---|---|---|---|---|")
        for n, recs in groups:
            if recs:
                by_count_policies(recs, f"n={n} ({len(recs)})")
    if which in ("all", "c"):
        print("\n## (c) Who is left out")
        who_is_left_out(rec100, "n=100")
        for n in [20, 50]:
            who_is_left_out(load(f"n{n}*.jsonl"), f"n={n}")
    if which in ("all", "d"):
        print("\n## (d) By-count tie-breaking, n=100")
        print("| pools | by-count policy | mean N2 | mean N3 | transplants @1 | gain@1 | @0.9 | @0.8 | @0.7 | @0.6 | p where by-count = 2-way [95% CI] |")
        print("|---|---|---|---|---|---|---|---|---|---|---|")
        by_count_policies([r for r in rec100 if r["seed"] < 20], "seeds 0-19")
        by_count_policies(rec100, f"all {len(rec100)}")
        kmin = np.array([r["kmin"] for r in rec100]); kmax = np.array([r["kmax"] for r in rec100])
        rep = np.array([r["repo_count_N3"] for r in rec100])
        print(f"pools where count-ties exist (kmin<kmax): {np.sum(kmin<kmax)}/{len(rec100)}; repo pick == kmin in {np.sum(rep==kmin)}, == kmax in {np.sum(rep==kmax)}, strictly between {np.sum((rep>kmin)&(rep<kmax))}")
        # does lexi_more2 equal the expected optimum for p in (2/3, 1)?
        same = 0
        for r in rec100:
            b = max(r["hull"], key=lambda t: (t[0] + 1.5 * 0.9 * t[1], -t[1]))
            if b[1] == r["kmin"]:
                same += 1
        print(f"lexi_more2 count plan has the same (N2,N3) as the expected-value optimum at p=0.9 in {same}/{len(rec100)} pools")
    if which in ("all", "t"):
        print("\n## Tissue sensitivity (n=100)")
        for tissue in [0.5, 0.7, 0.89]:
            recs = load("tissue*.jsonl", tissue=tissue) if tissue != 0.89 else rec100
            if recs:
                r = pstar_summary(recs, f"TISSUE_PASS_CHANCE={tissue}")
                M2 = np.mean([x["M2"] for x in recs]); T = np.mean([x["Tstar"] for x in recs])
                print(f"   2-way@1 {2*M2:.2f}, 3-way@1 {T:.2f}, arrows {np.mean([x['arrows'] for x in recs]):.0f}, rings3 {np.mean([x['rings3'] for x in recs]):.0f}")
