"""Shared helpers for the DonorBridge experiments (scratchpad only, not part of the repo).

Every solver variant below returns a plan (a list of ring tuples), like the team's solvers,
and keeps simple counters (nodes visited, branches pruned) so we can compare them.
"""

import os
import sys
import time

REPO = "/Users/vasumitra/Code/Donor-Bridge-V2/Donor-Bridge-V2"
sys.path.insert(0, os.path.join(REPO, "kidney_swap"))

from pool import make_pool, Family, Pool  # noqa: E402
from rings import find_rings, ring_value, plan_value  # noqa: E402
from greedy import GreedySolver  # noqa: E402
from exact import ExactSolver  # noqa: E402
from ilp import IlpSolver  # noqa: E402

TOL = 1e-9


# ---------------------------------------------------------------------------------------------
# V0: a copy of the team's ExactSolver with counters added (same logic, `used` is a list)
# ---------------------------------------------------------------------------------------------
class CountingExactV0:
    name = "V0 current (list used)"

    def solve(self, rings, p):
        self.rings = rings
        self.p = p
        self.nodes = 0
        self.bound_prunes = 0
        self.clash_skips = 0
        self.bound_calls = 0
        value, plan = self.best_from(0, [])
        return plan

    def most_we_could_add(self, start, used):
        self.bound_calls += 1
        best_share_of_family = {}
        for ring in self.rings[start:]:
            ring_clashes = False
            for family in ring:
                if family in used:
                    ring_clashes = True
            if not ring_clashes:
                share = ring_value(ring, self.p) / len(ring)
                for family in ring:
                    if family not in best_share_of_family or share > best_share_of_family[family]:
                        best_share_of_family[family] = share
        total = 0
        for family in best_share_of_family:
            total = total + best_share_of_family[family]
        return total

    def best_from(self, start, used):
        self.nodes += 1
        if start == len(self.rings):
            return 0, []
        skip_value, skip_plan = self.best_from(start + 1, used)
        ring = self.rings[start]
        for family in ring:
            if family in used:
                self.clash_skips += 1
                return skip_value, skip_plan
        used_after_taking = used + list(ring)
        most = ring_value(ring, self.p) + self.most_we_could_add(start + 1, used_after_taking)
        if most <= skip_value:
            self.bound_prunes += 1
            return skip_value, skip_plan
        rest_value, rest_plan = self.best_from(start + 1, used_after_taking)
        take_value = ring_value(ring, self.p) + rest_value
        if take_value > skip_value:
            return take_value, [ring] + rest_plan
        return skip_value, skip_plan


# ---------------------------------------------------------------------------------------------
# V1: identical, but `used` is a set (hashing: membership test is O(1) instead of O(n))
# ---------------------------------------------------------------------------------------------
class ExactSetV1(CountingExactV0):
    name = "V1 used as set"

    def solve(self, rings, p):
        self.rings = rings
        self.p = p
        self.nodes = 0
        self.bound_prunes = 0
        self.clash_skips = 0
        self.bound_calls = 0
        value, plan = self.best_from(0, set())
        return plan

    def best_from(self, start, used):
        self.nodes += 1
        if start == len(self.rings):
            return 0, []
        skip_value, skip_plan = self.best_from(start + 1, used)
        ring = self.rings[start]
        for family in ring:
            if family in used:
                self.clash_skips += 1
                return skip_value, skip_plan
        used_after_taking = set(used)
        for family in ring:
            used_after_taking.add(family)
        most = ring_value(ring, self.p) + self.most_we_could_add(start + 1, used_after_taking)
        if most <= skip_value:
            self.bound_prunes += 1
            return skip_value, skip_plan
        rest_value, rest_plan = self.best_from(start + 1, used_after_taking)
        take_value = ring_value(ring, self.p) + rest_value
        if take_value > skip_value:
            return take_value, [ring] + rest_plan
        return skip_value, skip_plan


class ExactSetSortedDescV2(ExactSetV1):
    """V1 after sorting the rings by value, biggest first (stable)."""
    name = "V2 set + rings sorted by value (desc)"

    def solve(self, rings, p):
        def value_of_ring(ring):
            return ring_value(ring, p)
        return ExactSetV1.solve(self, sorted(rings, key=value_of_ring, reverse=True), p)


class ExactSetSortedAscV2b(ExactSetV1):
    name = "V2b set + rings sorted by value (asc)"

    def solve(self, rings, p):
        def value_of_ring(ring):
            return ring_value(ring, p)
        return ExactSetV1.solve(self, sorted(rings, key=value_of_ring), p)


# ---------------------------------------------------------------------------------------------
# V3: V1 + memoisation on (start, frozenset(used))  -- the DP idea from the knapsack class
# ---------------------------------------------------------------------------------------------
class ExactMemoV3(ExactSetV1):
    name = "V3 set + memo on (start, used)"

    def solve(self, rings, p):
        self.memo = {}
        self.memo_hits = 0
        return ExactSetV1.solve(self, rings, p)

    def best_from(self, start, used):
        key = (start, frozenset(used))
        if key in self.memo:
            self.memo_hits += 1
            return self.memo[key]
        answer = ExactSetV1.best_from(self, start, used)
        self.memo[key] = answer
        return answer


class ExactMemoReducedV3b(ExactSetV1):
    """Memo key keeps only the used families that can still matter (appear in rings[start:])."""
    name = "V3b set + memo on (start, used that still matters)"

    def solve(self, rings, p):
        self.memo = {}
        self.memo_hits = 0
        # families_from[k] = every family that appears in rings[k:]
        self.families_from = [set() for _ in range(len(rings) + 1)]
        for k in range(len(rings) - 1, -1, -1):
            self.families_from[k] = set(self.families_from[k + 1])
            for family in rings[k]:
                self.families_from[k].add(family)
        return ExactSetV1.solve(self, rings, p)

    def best_from(self, start, used):
        still_matters = frozenset(used & self.families_from[start])
        key = (start, still_matters)
        if key in self.memo:
            self.memo_hits += 1
            return self.memo[key]
        answer = ExactSetV1.best_from(self, start, used)
        self.memo[key] = answer
        return answer


# ---------------------------------------------------------------------------------------------
# V4: classic branch and bound: take first, keep a global "best so far" (seeded by greedy),
#     and stop a branch when even the optimistic bound can't beat the best so far.
# ---------------------------------------------------------------------------------------------
class ExactIncumbentV4:
    name = "V4 take-first + best-so-far (greedy seed) + sorted"

    def __init__(self, sort_rings=True, seed_with_greedy=True):
        self.sort_rings = sort_rings
        self.seed_with_greedy = seed_with_greedy

    def solve(self, rings, p):
        if self.sort_rings:
            def value_of_ring(ring):
                return ring_value(ring, p)
            rings = sorted(rings, key=value_of_ring, reverse=True)
        self.rings = rings
        self.p = p
        self.nodes = 0
        self.bound_prunes = 0
        self.clash_skips = 0
        self.bound_calls = 0
        self.best_value = -1.0
        self.best_plan = []
        if self.seed_with_greedy:
            greedy_plan = GreedySolver().solve(rings, p)
            self.best_value = plan_value(greedy_plan, p)
            self.best_plan = list(greedy_plan)
        self.search(0, set(), 0.0, [])
        return self.best_plan

    def most_we_could_add(self, start, used):
        self.bound_calls += 1
        best_share_of_family = {}
        for ring in self.rings[start:]:
            ring_clashes = False
            for family in ring:
                if family in used:
                    ring_clashes = True
                    break
            if not ring_clashes:
                share = ring_value(ring, self.p) / len(ring)
                for family in ring:
                    if family not in best_share_of_family or share > best_share_of_family[family]:
                        best_share_of_family[family] = share
        total = 0
        for family in best_share_of_family:
            total = total + best_share_of_family[family]
        return total

    def search(self, start, used, value_so_far, plan_so_far):
        self.nodes += 1
        if start == len(self.rings):
            if value_so_far > self.best_value + TOL:
                self.best_value = value_so_far
                self.best_plan = list(plan_so_far)
            return
        if value_so_far + self.most_we_could_add(start, used) <= self.best_value + TOL:
            self.bound_prunes += 1
            return
        ring = self.rings[start]
        ring_clashes = False
        for family in ring:
            if family in used:
                ring_clashes = True
        if not ring_clashes:
            for family in ring:
                used.add(family)
            plan_so_far.append(ring)
            self.search(start + 1, used, value_so_far + ring_value(ring, self.p), plan_so_far)
            plan_so_far.pop()
            for family in ring:
                used.remove(family)
        else:
            self.clash_skips += 1
        self.search(start + 1, used, value_so_far, plan_so_far)


# ---------------------------------------------------------------------------------------------
# V5: family-by-family branching (what web/kidney.js fastExactSolve does), with best-so-far.
#     The lowest free family either joins one of its rings or stays unmatched.
# ---------------------------------------------------------------------------------------------
class ExactFamilyV5:
    name = "V5 family-by-family branching + best-so-far"

    def solve(self, rings, p):
        self.p = p
        self.nodes = 0
        self.bound_prunes = 0
        self.clash_skips = 0
        self.bound_calls = 0
        self.rings_of_family = {}
        for ring in rings:
            for family in ring:
                if family not in self.rings_of_family:
                    self.rings_of_family[family] = []
                self.rings_of_family[family].append(ring)

        def value_of_ring(ring):
            return ring_value(ring, p)
        for family in self.rings_of_family:
            self.rings_of_family[family] = sorted(self.rings_of_family[family], key=value_of_ring, reverse=True)
        self.families = sorted(self.rings_of_family.keys())
        self.best_value = -1.0
        self.best_plan = []
        greedy_plan = GreedySolver().solve(rings, p)
        self.best_value = plan_value(greedy_plan, p)
        self.best_plan = list(greedy_plan)
        self.search(0, set(), 0.0, [])
        return self.best_plan

    def bound(self, position, used):
        self.bound_calls += 1
        total = 0.0
        for k in range(position, len(self.families)):
            family = self.families[k]
            if family in used:
                continue
            for ring in self.rings_of_family[family]:
                clash = False
                for member in ring:
                    if member in used:
                        clash = True
                        break
                if not clash:
                    total = total + ring_value(ring, self.p) / len(ring)
                    break
        return total

    def search(self, position, used, value_so_far, plan_so_far):
        self.nodes += 1
        while position < len(self.families) and self.families[position] in used:
            position += 1
        if position == len(self.families):
            if value_so_far > self.best_value + TOL:
                self.best_value = value_so_far
                self.best_plan = list(plan_so_far)
            return
        if value_so_far + self.bound(position, used) <= self.best_value + TOL:
            self.bound_prunes += 1
            return
        family = self.families[position]
        for ring in self.rings_of_family[family]:
            clash = False
            for member in ring:
                if member in used:
                    clash = True
                    break
            if clash:
                continue
            for member in ring:
                used.add(member)
            plan_so_far.append(ring)
            self.search(position + 1, used, value_so_far + ring_value(ring, self.p), plan_so_far)
            plan_so_far.pop()
            for member in ring:
                used.remove(member)
        used.add(family)
        self.search(position + 1, used, value_so_far, plan_so_far)
        used.remove(family)


# ---------------------------------------------------------------------------------------------
# Plan property checks (the "verification" ideas)
# ---------------------------------------------------------------------------------------------
def plan_problems(plan, rings, pool, p, claimed_value=None):
    """Return a list of problems with a plan (empty list = plan is valid)."""
    problems = []
    ring_set = set(rings)
    seen = set()
    for ring in plan:
        if ring not in ring_set:
            problems.append(f"ring {ring} not in ring list")
        for family in ring:
            if family in seen:
                problems.append(f"family {family} used twice")
            seen.add(family)
        for k in range(len(ring)):
            giver = ring[k]
            receiver = ring[(k + 1) % len(ring)]
            if (giver, receiver) not in pool.arrows:
                problems.append(f"arrow {giver}->{receiver} missing for ring {ring}")
    if claimed_value is not None:
        total = 0.0
        for ring in plan:
            total += len(ring) * p ** len(ring)
        if abs(total - claimed_value) > 1e-9:
            problems.append("plan value mismatch")
    return problems


def now():
    return time.perf_counter()
