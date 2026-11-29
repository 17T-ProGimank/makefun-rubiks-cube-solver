// A 3x3x3 cube in cubie form, written for this entry from the standard Kociemba facelet layout.
// Faces in order U R F D L B. Corners URF UFL ULB UBR DFR DLF DBL DRB (0..7); edges UR UF UL UB DR DF
// DL DB FR FL BL BR (0..11). A cube is {cp, co, ep, eo}: where each cubie sits and how it is turned.
// A move number is face*3 + power (0 quarter clockwise, 1 half, 2 quarter counter-clockwise), the
// half-turn metric: each move counts one whatever its power.

export const FACES = 'URFDLB';

// The six quarter turns, as flat [cp(8), co(8), ep(12), eo(12)] tables. For a turn T, the cubie now at
// position i came from position T.cp[i] and picked up T.co[i] of twist (corners) or T.eo[i] of flip
// (edges). These are the cube's own geometry: a quarter turn cycles four corners and four edges.
export const TURNS = [
  // U: URF<-UBR, UFL<-URF, ULB<-UFL, UBR<-ULB; UR<-UB, UF<-UR, UL<-UF, UB<-UL
  [3, 0, 1, 2, 4, 5, 6, 7, 0, 0, 0, 0, 0, 0, 0, 0, 3, 0, 1, 2, 4, 5, 6, 7, 8, 9, 10, 11, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  // R: URF<-DFR, UBR<-URF, DFR<-DRB, DRB<-UBR; UR<-FR, DR<-BR, FR<-DR, BR<-UR
  [4, 1, 2, 0, 7, 5, 6, 3, 2, 0, 0, 1, 1, 0, 0, 2, 8, 1, 2, 3, 11, 5, 6, 7, 4, 9, 10, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  // F: URF<-UFL, UFL<-DLF, DFR<-URF, DLF<-DFR; UF<-FL, DF<-FR, FR<-UF, FL<-DF
  [1, 5, 2, 3, 0, 4, 6, 7, 1, 2, 0, 0, 2, 1, 0, 0, 0, 9, 2, 3, 4, 8, 6, 7, 1, 5, 10, 11, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1, 0, 0],
  // D: DFR<-DLF, DLF<-DBL, DBL<-DRB, DRB<-DFR; DR<-DF, DF<-DL, DL<-DB, DB<-DR
  [0, 1, 2, 3, 5, 6, 7, 4, 0, 0, 0, 0, 0, 0, 0, 0, 0, 1, 2, 3, 5, 6, 7, 4, 8, 9, 10, 11, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  // L: UFL<-ULB, ULB<-DBL, DLF<-UFL, DBL<-DLF; UL<-BL, DL<-FL, FL<-UL, BL<-DL
  [0, 2, 6, 3, 4, 1, 5, 7, 0, 1, 2, 0, 0, 2, 1, 0, 0, 1, 10, 3, 4, 5, 9, 7, 8, 2, 6, 11, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  // B: ULB<-UBR, UBR<-DRB, DBL<-ULB, DRB<-DBL; UB<-BR, DB<-BL, BL<-UB, BR<-DB
  [0, 1, 3, 7, 4, 5, 2, 6, 0, 0, 1, 2, 0, 0, 2, 1, 0, 1, 2, 11, 4, 5, 6, 10, 8, 9, 3, 7, 0, 0, 0, 1, 0, 0, 0, 1, 0, 0, 1, 1],
];

// Where each cubie's facelets sit in the 54-letter string (U/D facelet first for corners). The string reads
// U, R, F, D, L, B, nine facelets each, row by row as the face is seen from outside.
const CORNER_SPOTS = [
  [8, 9, 20], [6, 18, 38], [0, 36, 47], [2, 45, 11],
  [29, 26, 15], [27, 44, 24], [33, 53, 42], [35, 17, 51],
];
const EDGE_SPOTS = [
  [5, 10], [7, 19], [3, 37], [1, 46], [32, 16], [28, 25],
  [30, 43], [34, 52], [23, 12], [21, 41], [50, 39], [48, 14],
];
const CORNER_NAMES = ['URF', 'UFL', 'ULB', 'UBR', 'DFR', 'DLF', 'DBL', 'DRB'];
const EDGE_NAMES = ['UR', 'UF', 'UL', 'UB', 'DR', 'DF', 'DL', 'DB', 'FR', 'FL', 'BL', 'BR'];

/** A solved cube. */
export function solved() {
  return {
    cp: [0, 1, 2, 3, 4, 5, 6, 7],
    co: [0, 0, 0, 0, 0, 0, 0, 0],
    ep: [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11],
    eo: [0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0],
  };
}

/** A copy of a cube. */
export function copy(c) {
  return { cp: c.cp.slice(), co: c.co.slice(), ep: c.ep.slice(), eo: c.eo.slice() };
}

/** Applies one quarter turn of face f (0..5) to cube c, in place. */
export function quarter(c, f) {
  const t = TURNS[f];
  const cp = new Array(8);
  const co = new Array(8);
  for (let i = 0; i < 8; i++) {
    cp[i] = c.cp[t[i]];
    co[i] = (c.co[t[i]] + t[8 + i]) % 3;
  }
  const ep = new Array(12);
  const eo = new Array(12);
  for (let i = 0; i < 12; i++) {
    ep[i] = c.ep[t[16 + i]];
    eo[i] = (c.eo[t[16 + i]] + t[28 + i]) % 2;
  }
  c.cp = cp;
  c.co = co;
  c.ep = ep;
  c.eo = eo;
  return c;
}

/** Applies move number m (face*3 + power) to cube c, in place. */
export function turn(c, m) {
  const reps = (m % 3) + 1;
  for (let k = 0; k < reps; k++) quarter(c, (m / 3) | 0);
  return c;
}

/** Applies a list of move numbers to cube c, in place. */
export function apply(c, moves) {
  for (const m of moves) turn(c, m);
  return c;
}

export function isSolved(c) {
  for (let i = 0; i < 8; i++) if (c.cp[i] !== i || c.co[i] !== 0) return false;
  for (let i = 0; i < 12; i++) if (c.ep[i] !== i || c.eo[i] !== 0) return false;
  return true;
}

/** The 54-letter facelet string of cube c. */
export function toFacelets(c) {
  const out = new Array(54);
  for (let i = 0; i < 6; i++) out[9 * i + 4] = FACES[i];
  for (let i = 0; i < 8; i++) {
    const name = CORNER_NAMES[c.cp[i]];
    for (let n = 0; n < 3; n++) out[CORNER_SPOTS[i][(n + c.co[i]) % 3]] = name[n];
  }
  for (let i = 0; i < 12; i++) {
    const name = EDGE_NAMES[c.ep[i]];
    for (let n = 0; n < 2; n++) out[EDGE_SPOTS[i][(n + c.eo[i]) % 2]] = name[n];
  }
  return out.join('');
}

/** The cube a facelet string names, or null when it names no reachable cube. */
export function fromFacelets(s) {
  if (typeof s !== 'string' || !/^[URFDLB]{54}$/.test(s)) return null;
  for (let i = 0; i < 6; i++) if (s[9 * i + 4] !== FACES[i]) return null;
  const c = solved();
  const seenC = new Set();
  for (let i = 0; i < 8; i++) {
    const spots = CORNER_SPOTS[i];
    // The orientation is where the U/D colour sits among the three facelets.
    let ori = 0;
    while (ori < 3 && s[spots[ori]] !== 'U' && s[spots[ori]] !== 'D') ori++;
    if (ori === 3) return null;
    const a = s[spots[ori]];
    const b = s[spots[(ori + 1) % 3]];
    const d = s[spots[(ori + 2) % 3]];
    const j = CORNER_NAMES.findIndex((nm) => nm[0] === a && nm[1] === b && nm[2] === d);
    if (j < 0 || seenC.has(j)) return null;
    seenC.add(j);
    c.cp[i] = j;
    c.co[i] = ori;
  }
  const seenE = new Set();
  for (let i = 0; i < 12; i++) {
    const spots = EDGE_SPOTS[i];
    const a = s[spots[0]];
    const b = s[spots[1]];
    let j = EDGE_NAMES.findIndex((nm) => nm[0] === a && nm[1] === b);
    let o = 0;
    if (j < 0) {
      j = EDGE_NAMES.findIndex((nm) => nm[0] === b && nm[1] === a);
      o = 1;
    }
    if (j < 0 || seenE.has(j)) return null;
    seenE.add(j);
    c.ep[i] = j;
    c.eo[i] = o;
  }
  if (toFacelets(c) !== s) return null;
  return c;
}

/** The name of move number m: U, U2, U', R, ... */
export const moveName = (m) => FACES[(m / 3) | 0] + ['', '2', "'"][m % 3];

/** A move string (moves separated by white space) as move numbers, or null on a bad token. */
export function parseMoves(text) {
  const out = [];
  for (const tok of text.split(/\s+/)) {
    if (tok === '') continue;
    const m = /^([URFDLB])([2']?)$/.exec(tok);
    if (m === null) return null;
    out.push(FACES.indexOf(m[1]) * 3 + (m[2] === '' ? 0 : m[2] === '2' ? 1 : 2));
  }
  return out;
}
