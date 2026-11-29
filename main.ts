// Rubiks-cube-solver-01: one program answers a set of ten scrambled 3x3x3 cubes.
// It reads /input/<id>/cube.txt (a 54-letter facelet string, Kociemba order U R F D L B) and
// writes /output/<id>/solution.txt, a space-separated move string in the half-turn metric.
// Outside a container MAKEFUN_INPUT_DIR and MAKEFUN_OUTPUT_DIR stand in for /input and /output.
// The search budget is counted in nodes, never the clock, so two runs answer byte for byte the same.
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';
import { fromFacelets, moveName } from './cube.mjs';
import { initTables, solve } from './solver.mjs';

const I = process.env.MAKEFUN_INPUT_DIR ?? '/input';
const O = process.env.MAKEFUN_OUTPUT_DIR ?? '/output';

// The whole set's search budget, in nodes: the table build is outside it, and each cube takes an
// equal share of what is left, so a cube the search finishes early on hands its spare nodes to
// the cubes still to come. Node counts are deterministic, so the split is too.
const TOTAL_NODES = 300_000_000;

initTables();
const ids = readdirSync(I).sort();
let remaining = TOTAL_NODES;
for (let k = 0; k < ids.length; k++) {
  const id = ids[k];
  const share = Math.floor(remaining / (ids.length - k));
  let moves = null;
  try {
    const cube = fromFacelets(readFileSync(join(I, id, 'cube.txt'), 'utf8').trim());
    if (cube !== null) {
      const found = solve(cube, share);
      moves = found.moves;
      remaining -= found.nodes;
    }
  } catch {
    moves = null;
  }
  mkdirSync(join(O, id), { recursive: true });
  // An empty answer is still in the stated format (zero moves, zero points); a missing file is not.
  writeFileSync(join(O, id, 'solution.txt'), (moves ?? []).map(moveName).join(' ') + '\n');
}
