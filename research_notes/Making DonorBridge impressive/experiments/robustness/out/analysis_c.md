
## (c) Who is left out

### Who is left out: n=100 (pools = 500); mean families per pool
| pair type (patient-donor) | RSU class | in pool | unmatched 2-way | unmatched 3-way p=1 | unmatched 3-way p=0.8 | unmatched 3-way p=0.7 | unmatched by-count (more 2-way) | unmatched by-count (more 3-way) |
|---|---|---|---|---|---|---|---|---|
| A-AB | under-demanded | 3.75 | 3.31 | 3.10 | 3.12 | 3.16 | 3.16 | 3.11 |
| B-AB | under-demanded | 5.15 | 4.55 | 4.28 | 4.28 | 4.24 | 4.30 | 4.33 |
| O-A | under-demanded | 17.70 | 15.88 | 15.40 | 15.41 | 15.46 | 15.44 | 15.40 |
| O-AB | under-demanded | 6.06 | 5.81 | 6.05 | 6.05 | 6.05 | 6.05 | 6.05 |
| O-B | under-demanded | 24.61 | 22.12 | 21.93 | 21.93 | 21.87 | 21.90 | 21.96 |
| A-B | reciprocally-demanded | 14.96 | 2.07 | 1.03 | 1.01 | 1.03 | 0.99 | 1.00 |
| B-A | reciprocally-demanded | 15.02 | 2.20 | 1.32 | 1.31 | 1.31 | 1.25 | 1.27 |
| A-A | self-demanded | 1.25 | 0.51 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-AB | self-demanded | 0.15 | 0.11 | 0.04 | 0.05 | 0.04 | 0.04 | 0.04 |
| B-B | self-demanded | 2.38 | 0.55 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| O-O | self-demanded | 3.01 | 0.57 | 0.02 | 0.02 | 0.01 | 0.02 | 0.02 |
| A-O | over-demanded | 1.80 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-A | over-demanded | 0.40 | 0.01 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-B | over-demanded | 0.54 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-O | over-demanded | 0.64 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| B-O | over-demanded | 2.58 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| **total** | | 100.00 | 57.70 | 53.17 | 53.17 | 53.17 | 53.17 | 53.17 |

By RSU class:
| class | in pool | two_way | exp_p1.0 | exp_p0.8 | exp_p0.7 | count_kmin | count_kmax |
|---|---|---|---|---|---|---|---|
| under-demanded | 57.27 | 51.68 | 50.76 | 50.79 | 50.78 | 50.86 | 50.85 |
| reciprocally-demanded | 29.98 | 4.27 | 2.35 | 2.32 | 2.34 | 2.25 | 2.26 |
| self-demanded | 6.80 | 1.75 | 0.06 | 0.07 | 0.05 | 0.07 | 0.06 |
| over-demanded | 5.96 | 0.01 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
two_way: unmatched per pool 57.70; O-patient & non-O donor share 75.9%; any O patient share 76.9%
exp_p1.0: unmatched per pool 53.17; O-patient & non-O donor share 81.6%; any O patient share 81.6%
exp_p0.8: unmatched per pool 53.17; O-patient & non-O donor share 81.6%; any O patient share 81.6%
exp_p0.7: unmatched per pool 53.17; O-patient & non-O donor share 81.6%; any O patient share 81.6%
count_kmin: unmatched per pool 53.17; O-patient & non-O donor share 81.6%; any O patient share 81.7%
count_kmax: unmatched per pool 53.17; O-patient & non-O donor share 81.6%; any O patient share 81.7%
O patients per pool 51.39; O donors per pool 8.03; O patients matched 2-way 7.00, 3-way p=1 7.99; lower bound on unmatched O patients max(0, Opat-Odon) = 43.36
pools where no 3-cycle lies wholly inside the 2-way-unmatched set: 499/500; pools where some max 2-way plan can take an extra 3-cycle without breaking a swap (k_twofirst>0): 1/500; mean # 3-cycles with exactly 2 unmatched families: 389.4
3-way p=1 reaches the any-length ceiling in 355/500 pools and the blood-only ceiling in 336/500; 2-way reaches blood-only ceiling in 2/500. Mean gap 2-way->blood ceiling 4.95, 3-way->blood ceiling 0.42
3-cycles in p=1 expected plan that contain a back-arc (embedded 2-way): 3748 of solver-chosen plans' 3-cycles (mean 7.50 per pool)

### Who is left out: n=20 (pools = 986); mean families per pool
| pair type (patient-donor) | RSU class | in pool | unmatched 2-way | unmatched 3-way p=1 | unmatched 3-way p=0.8 | unmatched 3-way p=0.7 | unmatched by-count (more 2-way) | unmatched by-count (more 3-way) |
|---|---|---|---|---|---|---|---|---|
| A-AB | under-demanded | 0.73 | 0.69 | 0.64 | 0.64 | 0.64 | 0.64 | 0.64 |
| B-AB | under-demanded | 1.09 | 1.02 | 0.97 | 0.97 | 0.97 | 0.97 | 0.97 |
| O-A | under-demanded | 3.47 | 3.13 | 3.04 | 3.05 | 3.05 | 3.04 | 3.04 |
| O-AB | under-demanded | 1.19 | 1.17 | 1.18 | 1.18 | 1.18 | 1.17 | 1.18 |
| O-B | under-demanded | 4.84 | 4.38 | 4.29 | 4.30 | 4.29 | 4.30 | 4.31 |
| A-B | reciprocally-demanded | 2.99 | 0.83 | 0.67 | 0.67 | 0.67 | 0.66 | 0.66 |
| B-A | reciprocally-demanded | 3.14 | 0.96 | 0.82 | 0.82 | 0.82 | 0.82 | 0.82 |
| A-A | self-demanded | 0.19 | 0.15 | 0.01 | 0.01 | 0.01 | 0.01 | 0.01 |
| AB-AB | self-demanded | 0.03 | 0.03 | 0.02 | 0.02 | 0.02 | 0.02 | 0.02 |
| B-B | self-demanded | 0.48 | 0.29 | 0.03 | 0.03 | 0.03 | 0.02 | 0.02 |
| O-O | self-demanded | 0.62 | 0.34 | 0.17 | 0.18 | 0.18 | 0.18 | 0.18 |
| A-O | over-demanded | 0.40 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-A | over-demanded | 0.08 | 0.01 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-B | over-demanded | 0.11 | 0.01 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-O | over-demanded | 0.13 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| B-O | over-demanded | 0.50 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| **total** | | 20.00 | 13.00 | 11.85 | 11.85 | 11.85 | 11.85 | 11.85 |

By RSU class:
| class | in pool | two_way | exp_p1.0 | exp_p0.8 | exp_p0.7 | count_kmin | count_kmax |
|---|---|---|---|---|---|---|---|
| under-demanded | 11.32 | 10.39 | 10.12 | 10.13 | 10.12 | 10.13 | 10.13 |
| reciprocally-demanded | 6.13 | 1.79 | 1.49 | 1.48 | 1.49 | 1.48 | 1.48 |
| self-demanded | 1.32 | 0.80 | 0.23 | 0.24 | 0.24 | 0.24 | 0.24 |
| over-demanded | 1.22 | 0.02 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
two_way: unmatched per pool 13.00; O-patient & non-O donor share 66.8%; any O patient share 69.4%
exp_p1.0: unmatched per pool 11.85; O-patient & non-O donor share 71.9%; any O patient share 73.3%
exp_p0.8: unmatched per pool 11.85; O-patient & non-O donor share 71.9%; any O patient share 73.4%
exp_p0.7: unmatched per pool 11.85; O-patient & non-O donor share 71.9%; any O patient share 73.4%
count_kmin: unmatched per pool 11.85; O-patient & non-O donor share 71.9%; any O patient share 73.4%
count_kmax: unmatched per pool 11.85; O-patient & non-O donor share 71.9%; any O patient share 73.4%
O patients per pool 10.13; O donors per pool 1.65; O patients matched 2-way 1.10, 3-way p=1 1.44; lower bound on unmatched O patients max(0, Opat-Odon) = 8.48
pools where no 3-cycle lies wholly inside the 2-way-unmatched set: 982/986; pools where some max 2-way plan can take an extra 3-cycle without breaking a swap (k_twofirst>0): 6/986; mean # 3-cycles with exactly 2 unmatched families: 6.2
3-way p=1 reaches the any-length ceiling in 840/986 pools and the blood-only ceiling in 671/986; 2-way reaches blood-only ceiling in 167/986. Mean gap 2-way->blood ceiling 1.53, 3-way->blood ceiling 0.37
3-cycles in p=1 expected plan that contain a back-arc (embedded 2-way): 1199 of solver-chosen plans' 3-cycles (mean 1.22 per pool)

### Who is left out: n=50 (pools = 500); mean families per pool
| pair type (patient-donor) | RSU class | in pool | unmatched 2-way | unmatched 3-way p=1 | unmatched 3-way p=0.8 | unmatched 3-way p=0.7 | unmatched by-count (more 2-way) | unmatched by-count (more 3-way) |
|---|---|---|---|---|---|---|---|---|
| A-AB | under-demanded | 1.91 | 1.75 | 1.60 | 1.61 | 1.62 | 1.63 | 1.61 |
| B-AB | under-demanded | 2.60 | 2.35 | 2.19 | 2.20 | 2.20 | 2.19 | 2.20 |
| O-A | under-demanded | 8.97 | 8.07 | 7.85 | 7.87 | 7.87 | 7.90 | 7.87 |
| O-AB | under-demanded | 2.99 | 2.93 | 2.98 | 2.98 | 2.98 | 2.98 | 2.98 |
| O-B | under-demanded | 12.34 | 11.09 | 11.01 | 11.01 | 11.00 | 10.98 | 11.01 |
| A-B | reciprocally-demanded | 7.32 | 1.39 | 0.91 | 0.90 | 0.91 | 0.90 | 0.90 |
| B-A | reciprocally-demanded | 7.57 | 1.65 | 1.25 | 1.23 | 1.23 | 1.21 | 1.21 |
| A-A | self-demanded | 0.60 | 0.32 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-AB | self-demanded | 0.06 | 0.05 | 0.02 | 0.02 | 0.02 | 0.02 | 0.02 |
| B-B | self-demanded | 1.18 | 0.49 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| O-O | self-demanded | 1.50 | 0.50 | 0.07 | 0.07 | 0.07 | 0.07 | 0.08 |
| A-O | over-demanded | 0.89 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-A | over-demanded | 0.22 | 0.01 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-B | over-demanded | 0.28 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| AB-O | over-demanded | 0.31 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| B-O | over-demanded | 1.26 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
| **total** | | 50.00 | 30.60 | 27.89 | 27.90 | 27.90 | 27.89 | 27.89 |

By RSU class:
| class | in pool | two_way | exp_p1.0 | exp_p0.8 | exp_p0.7 | count_kmin | count_kmax |
|---|---|---|---|---|---|---|---|
| under-demanded | 28.80 | 26.19 | 25.64 | 25.67 | 25.66 | 25.68 | 25.67 |
| reciprocally-demanded | 14.89 | 3.04 | 2.16 | 2.13 | 2.14 | 2.11 | 2.12 |
| self-demanded | 3.35 | 1.36 | 0.10 | 0.10 | 0.09 | 0.10 | 0.10 |
| over-demanded | 2.96 | 0.01 | 0.00 | 0.00 | 0.00 | 0.00 | 0.00 |
two_way: unmatched per pool 30.60; O-patient & non-O donor share 72.2%; any O patient share 73.8%
exp_p1.0: unmatched per pool 27.89; O-patient & non-O donor share 78.3%; any O patient share 78.6%
exp_p0.8: unmatched per pool 27.90; O-patient & non-O donor share 78.3%; any O patient share 78.6%
exp_p0.7: unmatched per pool 27.90; O-patient & non-O donor share 78.3%; any O patient share 78.6%
count_kmin: unmatched per pool 27.89; O-patient & non-O donor share 78.4%; any O patient share 78.6%
count_kmax: unmatched per pool 27.89; O-patient & non-O donor share 78.4%; any O patient share 78.6%
O patients per pool 25.80; O donors per pool 3.96; O patients matched 2-way 3.21, 3-way p=1 3.89; lower bound on unmatched O patients max(0, Opat-Odon) = 21.84
pools where no 3-cycle lies wholly inside the 2-way-unmatched set: 500/500; pools where some max 2-way plan can take an extra 3-cycle without breaking a swap (k_twofirst>0): 0/500; mean # 3-cycles with exactly 2 unmatched families: 67.1
3-way p=1 reaches the any-length ceiling in 393/500 pools and the blood-only ceiling in 368/500; 2-way reaches blood-only ceiling in 15/500. Mean gap 2-way->blood ceiling 3.00, 3-way->blood ceiling 0.30
3-cycles in p=1 expected plan that contain a back-arc (embedded 2-way): 1751 of solver-chosen plans' 3-cycles (mean 3.50 per pool)
