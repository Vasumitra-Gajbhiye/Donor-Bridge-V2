"""Record the team's skip/take search tree on the 6-family example (same logic as exact.py)."""
import os, sys
sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))
import exp_common as E

class TreeNode:
    def __init__(self, label):
        self.label = label
        self.children = []
        self.note = ""

class RecordingExact(E.CountingExactV0):
    def solve(self, rings, p):
        self.root = TreeNode("start")
        self.current = self.root
        return E.CountingExactV0.solve(self, rings, p)

    def best_from(self, start, used):
        self.nodes += 1
        node = self.current
        if start == len(self.rings):
            node.note = "end: +0"
            return 0, []
        ring = self.rings[start]
        skip_child = TreeNode(f"skip {ring}")
        node.children.append(skip_child)
        self.current = skip_child
        skip_value, skip_plan = self.best_from(start + 1, used)
        for family in ring:
            if family in used:
                clash = TreeNode(f"take {ring}  X clashes with used {sorted(used)}")
                node.children.append(clash)
                return skip_value, skip_plan
        used_after = used + list(ring)
        most = E.ring_value(ring, self.p) + self.most_we_could_add(start + 1, used_after)
        if most <= skip_value:
            pruned = TreeNode(f"take {ring}  PRUNED: at most {most:.2f} <= skip {skip_value:.2f}")
            node.children.append(pruned)
            self.bound_prunes += 1
            return skip_value, skip_plan
        take_child = TreeNode(f"take {ring}  (bound {most:.2f} > skip {skip_value:.2f})")
        node.children.append(take_child)
        self.current = take_child
        rest_value, rest_plan = self.best_from(start + 1, used_after)
        take_value = E.ring_value(ring, self.p) + rest_value
        if take_value > skip_value:
            return take_value, [ring] + rest_plan
        return skip_value, skip_plan

def show(node, depth=0, out=None):
    out.append("  " * depth + node.label + (("  [" + node.note + "]") if node.note else ""))
    for child in node.children:
        show(child, depth + 1, out)

rings = [(1, 4), (2, 3), (2, 4), (3, 5), (2, 3, 4), (2, 5, 3), (2, 5, 4)]
for p in (1.0, 0.6):
    s = RecordingExact()
    plan = s.solve(rings, p)
    lines = []
    show(s.root, 0, lines)
    print(f"=== p = {p}: plan {plan} worth {E.plan_value(plan, p):.2f}; calls to best_from = {s.nodes}, "
          f"bound prunes = {s.bound_prunes}, clash skips = {s.clash_skips}; printed tree lines = {len(lines)}")
    if p == 1.0:
        print("\n".join(lines[:40]))
# full binary tree without any pruning would have 2^7 = 128 leaves
print("no pruning, no clash check: 2^7 =", 2 ** 7, "leaves")
