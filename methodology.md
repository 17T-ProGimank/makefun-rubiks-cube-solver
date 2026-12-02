# Methodology — rubiks-cube-solver-01 round 2

## The model

Round 2 keeps round 1's solver and adds a second and third search axis. The core is Herbert
Kociemba's two-phase algorithm, written from scratch for this entry:

- **Phase 1** walks the cube into the subgroup H where every corner and edge is oriented and
  the four middle-slice edges sit in the middle layer.
- **Phase 2** finishes inside H with quarter turns of U and D and half turns of the other
  faces.
- **The search** runs phase 1 by iterative deepening and tries the shortest phase-2
  completion for every phase-1 path it reaches, keeping the shortest solution it finds until
  a fixed node budget is spent.

**Three axes.** The same physical cube is solved three times: once as given, once rotated
about the F axis (U -> R) and once about the R axis (U -> F). A whole-cube rotation changes
which pair of faces plays the U/D role in the phase-1/phase-2 split, so each axis explores a
different family of short solutions, and the shortest of the three wins. The rotations are
derived from 3D geometry in `rotate.mjs`: each facelet has a 3D position and an outward
normal, and a rotation moves both, which fixes the facelet permutation exactly; colours
rename by the face map because a sticker's letter is its old face's letter renamed to the
face it moved to. A solution found on a rotated axis is mapped back to the original frame
(a move on rotated face G turns the original face that G came from).

**Cross-axis bound.** A later axis is only allowed to accept a solution strictly shorter
than the best found so far (`solve(cube, nodeBudget, maxLen)` starts its best length at
`maxLen`), so it never wastes nodes re-proving a length it already has. The node budget is
split equally across the three axes per cube, and cubes share one whole-set budget of
600,000,000 nodes with an equal split of what is left.

## Coordinates and tables

All coordinates are read off the cubie model in `cube.mjs` (faces U R F D L B; corners URF
UFL ULB UBR DFR DLF DBL DRB; edges UR UF UL UB DR DF DL DB FR FL BL BR; a move number is
face*3 + power, 0 quarter clockwise, 1 half, 2 quarter counter-clockwise):

| coordinate | meaning | range |
| --- | --- | --- |
| twist | corner orientations of the first seven corners, base 3 | 0..2186 |
| flip | edge orientations of the first eleven edges, base 2 | 0..2047 |
| slice | where the four middle-slice edges sit, and in what order | 0..11879 |
| corner6 | the first six corners, where they sit and in what order | 0..20159 |
| edge6 | the first six edges, where they sit and in what order (inside H only) | 0..20159 |
| edge3a / edge3b | the first three / next three edges, anywhere on the cube | 0..1319 each |
| parity | whether the corner permutation is odd | 0..1 |

The slice coordinate splits into a set (which four slots hold slice edges, 0..494) and an
order (how the four slice edges are arranged in them, 0..23): slice = set*24 + order. In H
the set is always the four middle slots, so phase 2 only moves the order. The edge
coordinate is tracked as two three-edge halves through phase 1 and merged on entry to
phase 2 through a 336x336 table (inside H each half stays under 336, since its three edges
sit in the eight top/bottom slots).

Pruning tables are exact breadth-first distances, built at run time in about two seconds:
twist x slice-set and flip x slice-set for phase 1; corner6 / edge6 x slice-order x parity
for phase 2. The move tables for every coordinate are built the same way. No tables are
shipped; everything is rebuilt from the code on every run.

## Measured results

Scores are the kit scorer's totals over 10 instances (1,000,000 for a 10-move average is
the scale's ceiling behaviour; shorter solutions score more). Practice is the kit's
practice set; sets A–D are freshly drawn from the kit's generator with random seeds
(recorded in `~/workspace/makefun/work/rubik-r2-check/seeds.txt`), never used for tuning.

| set | round 1 | round 2 | r2 mean moves | wall (r2) |
| --- | --- | --- | --- | --- |
| practice | 662,198 | 706,888 | 18.7 | 31.6 s |
| fresh A | 713,533 | 737,433 | 18.7 | 34.7 s |
| fresh B | 670,769 | 737,003 | 18.2 | 35.2 s |
| fresh C | 709,292 | 703,690 | 18.3 | 34.1 s |
| fresh D | 672,770 | 707,881 | 18.9 | 33.0 s |
| fresh mean | 691,591 | 721,502 | 18.5 | — |

Round 2 gains +44,690 on practice (+6.8%) and +29,911 on the fresh-set mean (+4.3%) over
round 1, winning 3 of the 4 fresh sets, and sits about 142,000 points above the house
baseline two-phase 1.0.0 (564,967 on practice, mean 21.8 moves). The one loss, set C
(−5,602), is the cost of the split: axis 0 gets a third of the per-cube budget where round
1 spent the whole budget on one axis, so on a set where the as-given axis already holds
the best solutions the extra axes do not repay their share. Every instance is answered on
every set (no empty solutions). The run takes 31–35 seconds of the 60-second wall budget.

**Determinism check.** The budget counts search nodes, never the clock, and the whole set
shares one node budget with an equal split of what is left, so two runs on one set answer
byte for byte the same. Verified by running the entry twice on fresh set A and diffing the
outputs: identical.

## Verification method

Every solution is verified by the kit's own scorer (`program/scorer/score.ts`), which
replays each solution's moves on the scrambled cube and checks it reaches the solved state
before awarding points for length. The practice and fresh-set scores above are all scorer
outputs, not the solver's self-report. The entry was also checked with `node --check` on
every `.mjs`/`.ts` file before running.
