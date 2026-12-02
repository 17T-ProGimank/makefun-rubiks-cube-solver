// Rubiks-cube-solver-01 round 2: one program answers a set of ten scrambled 3x3x3 cubes.
// It reads /input/<id>/cube.txt (a 54-letter facelet string, Kociemba order U R F D L B) and
// writes /output/<id>/solution.txt, a space-separated move string in the half-turn metric.
// Outside a container MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR stand in for /input and /output.
// The search budget is counted in nodes, never the clock, so two runs answer byte for byte the same.
//
// Three axes: the cube is solved three times — once as given, once rotated about the F axis and
// once about the R axis (whole-cube rotations, so a different pair of faces plays the U/D role in
// each phase-1/phase-2 split) — and the shortest of the three solutions wins. A later axis only
// accepts a solution strictly shorter than the best so far, so its search never wastes nodes
// re-proving a length it already has.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromFacelets, moveName, parseMoves, toFacelets } from './cube.mjs';
import { ROT_X, ROT_Z, mapBack, relabel } from './rotate.mjs';
import { initTables, solve } from './solver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The whole set's search budget, in nodes: the table build is outside it, and each cube takes an
// equal share of what is left, so a cube the search finishes early on hands its spare nodes to
// the cubes still to come. Each cube's share is split equally across the three axes. Node counts
// are deterministic, so the split is too.
const TOTAL_NODES = 600_000_000;

initTables();
const ids = readdirSync(I).sort();
let remaining = TOTAL_NODES;
for (let k = 0; k < ids.length; k++) {
  const id = ids[k];
  const share = Math.floor(remaining / (ids.length - k));
  const perAxis = Math.floor(share / 3);
  let moves = null;
  try {
    const cube = fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
    if (cube !== null) {
      // Axis 0: the cube as given.
      let found = solve(cube, perAxis);
      let best = found.moves;
      let used = found.nodes;
      // Axes 1 and 2: the same physical cube, relabelled by a whole-cube rotation, solved with
      // the best length so far as a strict upper bound, then mapped back to the original frame.
      for (const rot of [ROT_Z, ROT_X]) {
        const rotated = fromFacelets(relabel(toFacelets(cube), rot));
        const foundRot = solve(rotated, perAxis, best === null ? 23 : best.length);
        used += foundRot.nodes;
        if (foundRot.moves !== null && (best === null || foundRot.moves.length < best.length)) {
          best = parseMoves(mapBack(foundRot.moves.map(moveName), rot).join(' '));
        }
      }
      moves = best;
      remaining -= used;
    }
  } catch {
    moves = null;
  }
  mkdirSync(join(O, id), { recursive: true });
  // An empty answer is still in the stated format (zero moves, zero points); a missing file is not.
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
