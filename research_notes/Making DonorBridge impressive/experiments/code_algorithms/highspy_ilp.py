"""An ILP for the ring-picking problem written straight against highspy (no pulp).
Used to test whether the real ILP can run inside Pyodide, where pulp is not packaged."""
import highspy


def ilp_with_highspy(rings, p):
    if len(rings) == 0:
        return []
    h = highspy.Highs()
    h.setOptionValue("output_flag", False)
    for k in range(len(rings)):
        size = len(rings[k])
        h.addVar(0.0, 1.0)
        h.changeColCost(k, size * p ** size)
        h.changeColIntegrality(k, highspy.HighsVarType.kInteger)
    h.changeObjectiveSense(highspy.ObjSense.kMaximize)
    rings_of_family = {}
    for k in range(len(rings)):
        for family in rings[k]:
            rings_of_family.setdefault(family, []).append(k)
    for family in rings_of_family:
        columns = rings_of_family[family]
        h.addRow(-highspy.kHighsInf, 1.0, len(columns), columns, [1.0] * len(columns))
    h.run()
    values = h.getSolution().col_value
    plan = []
    for k in range(len(rings)):
        if values[k] > 0.5:
            plan.append(rings[k])
    return plan
