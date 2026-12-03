"""Fast, exact research engine for the DonorBridge robustness experiments.

NOT beginner code: this is scratch research code. It reuses the repo's own
make_pool and find_rings (so pools and rings are identical to the project),
and replaces the per-p ILP re-solves by an exact parametric analysis:

  A plan's value at p depends only on (N2, N3) = (# 2-way swaps, # 3-way rings):
      value(p) = 2 p^2 N2 + 3 p^3 N3 = 2 p^2 (N2 + 1.5 p N3)
  So the expected-value optimum at p maximises N2 + lam * N3 with lam = 1.5 p.
  We find every (N2, N3) vertex of the upper hull that is optimal for some lam in
  [LAM_LO, LAM_HI] with exact (Fraction) tie tests. Then V(p) is exact for every p
  in [LAM_LO / 1.5, LAM_HI / 1.5] without any grid.

HiGHS is called directly (highspy) with mip_rel_gap = 0 so the optima are exact.
"""

import sys
import time
from fractions import Fraction

REPO = "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2"
sys.path.insert(0, REPO + "/kidney_swap")

import numpy as np
import highspy

import pool as pool_module
from pool import make_pool, can_give
from rings import find_rings

INF = highspy.kHighsInf
LAM_LO = Fraction(3, 5)   # p = 0.4
LAM_HI = Fraction(3, 2)   # p = 1.0
BLOOD = ["O", "A", "B", "AB"]


def new_highs():
    h = highspy.Highs()
    h.setOptionValue("output_flag", False)
    h.setOptionValue("mip_rel_gap", 0.0)
    h.setOptionValue("mip_abs_gap", 1e-7)
    h.setOptionValue("threads", 1)
    return h


class RingModel:
    """Set-packing ILP over rings: one binary per ring, each family in <= 1 chosen ring."""

    def __init__(self, rings, family_ids):
        self.rings = rings
        self.n = len(rings)
        self.size = np.array([len(r) for r in rings], dtype=float)
        self.is3 = (self.size == 3).astype(float)
        self.is2 = (self.size == 2).astype(float)
        self.idx3 = np.where(self.is3 > 0)[0].astype(np.int32)
        self.extra_rows = 0
        if self.n == 0:
            return
        row_of = {}
        for k, f in enumerate(family_ids):
            row_of[f] = k
        m = len(family_ids)
        starts = [0]
        index = []
        for r in rings:
            for f in r:
                index.append(row_of[f])
            starts.append(len(index))
        lp = highspy.HighsLp()
        lp.num_col_ = self.n
        lp.num_row_ = m
        lp.col_cost_ = np.zeros(self.n)
        lp.col_lower_ = np.zeros(self.n)
        lp.col_upper_ = np.ones(self.n)
        lp.row_lower_ = np.full(m, -INF)
        lp.row_upper_ = np.ones(m)
        lp.a_matrix_.format_ = highspy.MatrixFormat.kColwise
        lp.a_matrix_.start_ = np.array(starts, dtype=np.int32)
        lp.a_matrix_.index_ = np.array(index, dtype=np.int32)
        lp.a_matrix_.value_ = np.ones(len(index))
        lp.integrality_ = [highspy.HighsVarType.kInteger] * self.n
        lp.sense_ = highspy.ObjSense.kMaximize
        self.m = m
        self.h = new_highs()
        self.h.passModel(lp)

    def _solve(self, cost, maximize=True):
        if self.n == 0:
            return 0, 0, np.zeros(0)
        h = self.h
        h.changeColsCost(self.n, np.arange(self.n, dtype=np.int32), np.asarray(cost, dtype=float))
        h.changeObjectiveSense(highspy.ObjSense.kMaximize if maximize else highspy.ObjSense.kMinimize)
        h.run()
        status = h.getModelStatus()
        if status != highspy.HighsModelStatus.kOptimal:
            raise RuntimeError("HiGHS status " + str(status))
        x = np.array(h.getSolution().col_value)
        x = (x > 0.5).astype(float)
        n2 = int(round(float(np.dot(x, self.is2))))
        n3 = int(round(float(np.dot(x, self.is3))))
        return n2, n3, x

    def solve_lambda(self, lam):
        return self._solve(self.is2 + float(lam) * self.is3)

    def plan_from_x(self, x):
        plan = []
        for k in range(self.n):
            if x[k] > 0.5:
                plan.append(self.rings[k])
        return plan

    def add_row(self, coeffs, lower, upper):
        nz = np.where(coeffs != 0)[0].astype(np.int32)
        self.h.addRow(lower, upper, len(nz), nz, coeffs[nz])
        self.extra_rows += 1

    def drop_last_row(self):
        self.h.deleteRows(1, np.array([self.m + self.extra_rows - 1], dtype=np.int32))
        self.extra_rows -= 1

    def set_three_allowed(self, allowed):
        if self.n == 0 or len(self.idx3) == 0:
            return
        upper = np.ones(len(self.idx3)) if allowed else np.zeros(len(self.idx3))
        self.h.changeColsBounds(len(self.idx3), self.idx3, np.zeros(len(self.idx3)), upper)


def hull_points(model, lam_lo=LAM_LO, lam_hi=LAM_HI):
    """All (N2, N3) points that are optimal for some lam in [lam_lo, lam_hi] (exact)."""
    if model.n == 0:
        return [(0, 0)], 0
    solves = 0
    a2, a3, _ = model.solve_lambda(lam_lo)
    b2, b3, _ = model.solve_lambda(lam_hi)
    solves += 2
    points = {(a2, a3), (b2, b3)}
    stack = [((a2, a3), (b2, b3))]
    while stack:
        A, B = stack.pop()
        if A[1] == B[1]:
            continue
        lam_c = Fraction(A[0] - B[0], B[1] - A[1])
        c2, c3, _ = model.solve_lambda(lam_c)
        solves += 1
        if c2 + lam_c * c3 > A[0] + lam_c * A[1]:
            points.add((c2, c3))
            stack.append((A, (c2, c3)))
            stack.append(((c2, c3), B))
    return sorted(points, key=lambda t: t[1]), solves


def best_at(points, p):
    """Return (N2, N3) maximising N2 + 1.5 p N3 among the hull points (ties -> fewer N3)."""
    lam = 1.5 * p
    best = None
    for (n2, n3) in points:
        v = n2 + lam * n3
        if best is None or v > best[0] + 1e-12:
            best = (v, n2, n3)
    return best[1], best[2]


def count_tie_range(model):
    """T* = max transplants; kmin / kmax = fewest / most 3-cycles among plans with T*."""
    if model.n == 0:
        return 0, 0, 0, None
    n2, n3, x_any = model._solve(model.size)
    t_star = 2 * n2 + 3 * n3
    model.add_row(model.size, t_star - 0.5, INF)
    _, kmin, x_min = model._solve(model.is3, maximize=False)
    _, kmax, x_max = model._solve(model.is3, maximize=True)
    model.drop_last_row()
    return t_star, kmin, kmax, (n3, x_min, x_max)


def two_first(model, m2):
    """Most 3-cycles you can add while keeping a maximum set of M2 2-way swaps."""
    if model.n == 0 or len(model.idx3) == 0:
        return 0
    model.add_row(model.is2, m2 - 0.5, INF)
    _, n3, _ = model._solve(model.is3, maximize=True)
    model.drop_last_row()
    return n3


def any_length_ceiling(pool):
    """Max families covered by vertex-disjoint cycles of ANY length (assignment LP, integral)."""
    fams = [f.id for f in pool.families]
    pos = {f: i for i, f in enumerate(fams)}
    n = len(fams)
    if n == 0:
        return 0
    arcs = list(pool.arrows) + [(f, f) for f in fams]
    ncol = len(arcs)
    starts = [0]
    index = []
    cost = []
    for (i, j) in arcs:
        index.append(pos[i])          # out-row of i
        index.append(n + pos[j])      # in-row of j
        starts.append(len(index))
        cost.append(0.0 if i == j else 1.0)
    lp = highspy.HighsLp()
    lp.num_col_ = ncol
    lp.num_row_ = 2 * n
    lp.col_cost_ = np.array(cost)
    lp.col_lower_ = np.zeros(ncol)
    lp.col_upper_ = np.ones(ncol)
    lp.row_lower_ = np.ones(2 * n)
    lp.row_upper_ = np.ones(2 * n)
    lp.a_matrix_.format_ = highspy.MatrixFormat.kColwise
    lp.a_matrix_.start_ = np.array(starts, dtype=np.int32)
    lp.a_matrix_.index_ = np.array(index, dtype=np.int32)
    lp.a_matrix_.value_ = np.ones(len(index))
    lp.sense_ = highspy.ObjSense.kMaximize
    h = new_highs()
    h.passModel(lp)
    h.run()
    return int(round(h.getInfo().objective_function_value))


def blood_only_ceiling(pool):
    """Max families in cycles of any length if tissue never failed (type-level circulation LP)."""
    counts = {}
    for f in pool.families:
        key = (f.patient_blood, f.donor_blood)
        counts[key] = counts.get(key, 0) + 1
    xkeys = list(counts.keys())
    fkeys = []
    for d in BLOOD:
        for q in BLOOD:
            if can_give(d, q):
                fkeys.append((d, q))
    ncol = len(xkeys) + len(fkeys)
    # rows: donor-type balance (4), patient-type balance (4)
    rows = {}
    for t in BLOOD:
        rows[("D", t)] = len(rows)
    for t in BLOOD:
        rows[("P", t)] = len(rows)
    starts = [0]
    index = []
    value = []
    cost = []
    upper = []
    for (pat, don) in xkeys:
        index += [rows[("D", don)], rows[("P", pat)]]
        value += [-1.0, -1.0]
        starts.append(len(index))
        cost.append(1.0)
        upper.append(float(counts[(pat, don)]))
    for (d, q) in fkeys:
        index += [rows[("D", d)], rows[("P", q)]]
        value += [1.0, 1.0]
        starts.append(len(index))
        cost.append(0.0)
        upper.append(INF)
    lp = highspy.HighsLp()
    lp.num_col_ = ncol
    lp.num_row_ = 8
    lp.col_cost_ = np.array(cost)
    lp.col_lower_ = np.zeros(ncol)
    lp.col_upper_ = np.array(upper)
    lp.row_lower_ = np.zeros(8)
    lp.row_upper_ = np.zeros(8)
    lp.a_matrix_.format_ = highspy.MatrixFormat.kColwise
    lp.a_matrix_.start_ = np.array(starts, dtype=np.int32)
    lp.a_matrix_.index_ = np.array(index, dtype=np.int32)
    lp.a_matrix_.value_ = np.array(value)
    lp.sense_ = highspy.ObjSense.kMaximize
    h = new_highs()
    h.passModel(lp)
    h.run()
    return int(round(h.getInfo().objective_function_value))


def type_of(f):
    return f.patient_blood + "-" + f.donor_blood   # patient-donor, RSU notation


def matched_set(plan):
    s = set()
    for r in plan:
        for f in r:
            s.add(f)
    return s


def analyse_pool(n, seed, with_repo_ilp=False, with_plans=False, tissue=None, lite=False):
    """Everything we need about one pool, as a plain dict (JSON-safe)."""
    t0 = time.time()
    if tissue is not None:
        pool_module.TISSUE_PASS_CHANCE = tissue
    pool = make_pool(n, seed)
    rings = find_rings(pool, 3)
    t_rings = time.time() - t0
    fam_ids = [f.id for f in pool.families]
    model = RingModel(rings, fam_ids)
    rec = {"n": n, "seed": seed, "tissue": pool_module.TISSUE_PASS_CHANCE,
           "arrows": len(pool.arrows),
           "rings2": int(sum(1 for r in rings if len(r) == 2)),
           "rings3": int(sum(1 for r in rings if len(r) == 3))}

    # 2-way optimum (max # 2-cycles)
    model.set_three_allowed(False)
    m2, _, x_two = model._solve(model.is2)
    model.set_three_allowed(True)
    rec["M2"] = m2

    # exact hull of (N2, N3) for lam in [0.6, 1.5]  (p in [0.4, 1.0])
    pts, solves = hull_points(model)
    rec["hull"] = [list(p) for p in pts]
    rec["hull_solves"] = solves

    # count policy tie range (lite: skip the two extra lexicographic solves)
    if lite:
        t_star = max(2 * a + 3 * b for (a, b) in pts)
        kmin = kmax = None
        extra = None
        rec["lite"] = True
    else:
        t_star, kmin, kmax, extra = count_tie_range(model)
    rec["Tstar"] = t_star
    rec["kmin"] = kmin
    rec["kmax"] = kmax
    rec["k_highspy_any"] = extra[0] if extra else 0

    # "never break a 2-way swap" policy
    rec["k_twofirst"] = 0 if lite else two_first(model, m2)

    # ceilings
    rec["ceiling_any_length"] = any_length_ceiling(pool)
    rec["ceiling_blood_only"] = blood_only_ceiling(pool)

    # blood-type composition
    types = {}
    for f in pool.families:
        types[type_of(f)] = types.get(type_of(f), 0) + 1
    rec["types"] = types

    if with_plans and model.n > 0:
        fam_type = {f.id: type_of(f) for f in pool.families}
        plans = {"two_way": model.plan_from_x(x_two)}
        for label, p in [("exp_p1.0", 1.0), ("exp_p0.7", 0.7), ("exp_p0.8", 0.8)]:
            _, _, x = model.solve_lambda(Fraction(3, 2) * Fraction(str(p)))
            plans[label] = model.plan_from_x(x)
        if extra:
            plans["count_kmin"] = model.plan_from_x(extra[1])
            plans["count_kmax"] = model.plan_from_x(extra[2])
        unmatched = {}
        for label, plan in plans.items():
            ms = matched_set(plan)
            tally = {}
            for f in fam_ids:
                if f not in ms:
                    tally[fam_type[f]] = tally.get(fam_type[f], 0) + 1
            unmatched[label] = tally
        rec["unmatched_types"] = unmatched
        # 3-cycles that live entirely inside the 2-way-unmatched set
        un2 = set(fam_ids) - matched_set(plans["two_way"])
        inside = 0
        touching1 = 0
        for r in rings:
            if len(r) == 3:
                k_un = sum(1 for f in r if f in un2)
                if k_un == 3:
                    inside += 1
                elif k_un == 2:
                    touching1 += 1
        rec["three_cycles_inside_unmatched2"] = inside
        rec["three_cycles_with_2_unmatched"] = touching1
        # back-arcs: 3-cycles in the p=1 expected plan that contain an embedded 2-way swap
        back = 0
        for r in plans["exp_p1.0"]:
            if len(r) == 3:
                a, b, c = r
                if (b, a) in pool.arrows or (c, b) in pool.arrows or (a, c) in pool.arrows:
                    back += 1
        rec["exp_p1_three_with_backarc"] = back

    if with_repo_ilp:
        from ilp import IlpSolver
        t1 = time.time()
        plan = IlpSolver().solve(rings, 1.0)
        rec["repo_count_N2"] = sum(1 for r in plan if len(r) == 2)
        rec["repo_count_N3"] = sum(1 for r in plan if len(r) == 3)
        rec["repo_ilp_seconds"] = time.time() - t1

    rec["seconds"] = time.time() - t0
    rec["seconds_rings"] = t_rings
    return rec
