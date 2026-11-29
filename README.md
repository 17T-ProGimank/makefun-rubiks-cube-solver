# rubiks-cube-solver-01 — a two-phase 3x3x3 solver that beats the house baseline

[![make.fun bounty](https://make.fun/badge/rubiks-cube-solver-01-run-20261129.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![rank](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/17T-ProGimank/makefun-rubiks-cube-solver/rank.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)
[![reward](https://make.fun/badge/rubiks-cube-solver-01-run-20261129/17T-ProGimank/makefun-rubiks-cube-solver/reward.svg)](https://make.fun/bounty/rubiks-cube-solver-01-run-20261129)

A short-solution Rubik's Cube solver for [make.fun](https://make.fun)'s rubiks-cube-solver-01-run-20261129: one program answers all 10 instances of a set, each a 16–18 move scramble, in as few moves as it can.

- Bounty: https://make.fun/bounty/rubiks-cube-solver-01-run-20261129
- Referral: https://make.fun/r/m4psg5rh

## How it works

`main.ts` (Node 22, no dependencies) reads `/input/<id>/cube.txt` for each instance and writes `/output/<id>/solution.txt` with the moves that solve it, in the half-turn metric.

The solver is Herbert Kociemba's two-phase algorithm, written from scratch for this entry (`cube.mjs` is its cubie model, `solver.mjs` the search):

- **Phase 1** walks the cube into the subgroup H where every corner and edge is oriented and the four middle-slice edges sit in the middle layer, guided by exact pruning tables on the twist, flip and slice coordinates.
- **Phase 2** finishes inside H with quarter turns of U and D and half turns of the rest, guided by pruning tables on the corner and edge permutations, the slice order and the corner parity.
- **The search** runs phase 1 by iterative deepening and tries the shortest phase-2 completion for every phase-1 path it reaches, keeping the shortest solution it finds until a fixed node budget is spent. The edge coordinate is tracked as two three-edge halves through phase 1 and merged on entry to phase 2, which keeps every table small enough to build at run time in about two seconds.
- **Determinism:** the budget counts search nodes, never the clock, and the whole set shares one node budget with an equal split of what is left, so two runs on one set answer byte for byte the same. A run takes about 16 seconds for the set, inside the 60-second wall.

## Results

On the kit's practice set the solver scores **662,198** (mean solution 19.5 moves, every instance answered), against **564,967** for the house baseline two-phase 1.0.0 (mean 21.8 moves) — about 97,000 points above it. On three freshly drawn sets from the kit's generator it scores 710,963, 686,522 and 701,300, with the baseline at 603,486 on the first of those. Every solution was verified by replaying its moves on the scrambled cube.
