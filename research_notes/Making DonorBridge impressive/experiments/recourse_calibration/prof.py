import sys, cProfile, pstats
sys.path.insert(0, "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/experiments/recourse_calibration")
import exp2_monte_carlo as m
m.P_LIST = [0.7]
cProfile.run("m.mc_pool((0, 100, 10, 0.89, 'repo'))", "/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/prof.out")
s = pstats.Stats("/private/tmp/claude-501/-Users-vasumitra-Code-Donor-Bridge-V2-Donor-Bridge-V2/40e4a267-ee68-46a3-b65d-6ddad04c77f7/scratchpad/prof.out"); s.sort_stats("cumulative").print_stats(15)
