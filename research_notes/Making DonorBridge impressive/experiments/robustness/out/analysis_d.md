
## (d) By-count tie-breaking, n=100
| pools | by-count policy | mean N2 | mean N3 | transplants @1 | gain@1 | @0.9 | @0.8 | @0.7 | @0.6 | p where by-count = 2-way [95% CI] |
|---|---|---|---|---|---|---|---|---|---|---|
| seeds 0-19 | repo IlpSolver at p=1 (HiGHS arbitrary tie) | 9.75 | 9.55 | 48.15 | +10.7% | +4.1% | -2.5% | -9.1% | -15.7% | 0.838 [0.799, 0.873] |
| seeds 0-19 | max transplants, then most 2-way swaps | 17.10 | 4.65 | 48.15 | +10.7% | +7.5% | +4.3% | +1.1% | -2.1% | 0.667 [0.667, 0.667] |
| seeds 0-19 | max transplants, then most 3-way rings | 8.70 | 10.25 | 48.15 | +10.7% | +3.6% | -3.4% | -10.5% | -17.6% | 0.849 [0.814, 0.880] |
| seeds 0-19 | max 2-way swaps first, then add 3-ways (never break a swap) | 21.75 | 0.00 | 43.50 | +0.0% | +0.0% | +0.0% | +0.0% | +0.0% | nan [nan, nan] |
| all 500 | repo IlpSolver at p=1 (HiGHS arbitrary tie) | 10.83 | 8.39 | 46.83 | +10.7% | +4.8% | -1.2% | -7.1% | -13.1% | 0.820 [0.813, 0.827] |
| all 500 | max transplants, then most 2-way swaps | 16.63 | 4.52 | 46.83 | +10.7% | +7.5% | +4.3% | +1.1% | -2.1% | 0.666 [0.666, 0.667] |
| all 500 | max transplants, then most 3-way rings | 10.14 | 8.85 | 46.83 | +10.7% | +4.4% | -1.8% | -8.1% | -14.4% | 0.829 [0.823, 0.836] |
| all 500 | max 2-way swaps first, then add 3-ways (never break a swap) | 21.15 | 0.00 | 42.31 | +0.0% | +0.0% | +0.0% | +0.0% | +0.0% | 0.000 [0.000, 0.000] |
pools where count-ties exist (kmin<kmax): 446/500; repo pick == kmin in 84, == kmax in 414, strictly between 56
lexi_more2 count plan has the same (N2,N3) as the expected-value optimum at p=0.9 in 500/500 pools
