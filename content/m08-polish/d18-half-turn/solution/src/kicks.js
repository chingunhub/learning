import { collides } from './collision.js';
import { KICKS_LONG_A, KICKS_LONG_B, KICKS_MAIN } from './config.js';

// Your kick table: the spots to try for a turned piece, in order.
// Each entry is [dRow, dCol]. The first one that fits wins.
export const KICKS = [
  [0, 0], // in place
  [0, -1], // one left
  [0, 1], // one right
  [-1, 0], // one up: a piece resting on something
  [0, -2], // two left: the long piece against the right wall
  [0, 2], // two right: the long piece against the left wall
  [-2, 0], // two up: the long piece lying on the floor
];

// The piece, moved to the first spot in `kicks` where it doesn't collide.
// null if it collides at every one of them.
export function findKick(grid, piece, kicks) {
  for (const [dRow, dCol] of kicks) {
    const moved = { ...piece, row: piece.row + dRow, col: piece.col + dCol };
    // The first one that fits wins: return straight away.
    if (!collides(grid, moved)) return moved;
  }
  return null;
}

// The same list for the turn that undoes it: every kick points the opposite way.
export function negateKicks(kicks) {
  return kicks.map(([dRow, dCol]) => [-dRow, -dCol]);
}

// The same list for the mirror-image turn: every sideways kick is flipped.
export function mirrorKicks(kicks) {
  return kicks.map(([dRow, dCol]) => [dRow, -dCol]);
}

// Which list to search, for each turn, written as 'from>to'.
// Facing 1 is pointing right and facing 3 is pointing left. A turn into facing 1 uses the base
// list, and a turn out of it uses the opposite. Facing 3 is the mirror image of all that.
export const MAIN_TABLE = {
  '0>1': KICKS_MAIN,
  '2>1': KICKS_MAIN,
  '1>0': negateKicks(KICKS_MAIN),
  '1>2': negateKicks(KICKS_MAIN),
  '0>3': mirrorKicks(KICKS_MAIN),
  '2>3': mirrorKicks(KICKS_MAIN),
  '3>0': negateKicks(mirrorKicks(KICKS_MAIN)),
  '3>2': negateKicks(mirrorKicks(KICKS_MAIN)),
};

// The long piece turns around a point between cells, so it needs lists of its own.
export const LONG_TABLE = {
  '0>1': KICKS_LONG_A,
  '1>0': negateKicks(KICKS_LONG_A),
  '1>2': KICKS_LONG_B,
  '2>1': negateKicks(KICKS_LONG_B),
  '2>3': negateKicks(KICKS_LONG_A),
  '3>2': KICKS_LONG_A,
  '3>0': negateKicks(KICKS_LONG_B),
  '0>3': KICKS_LONG_B,
};

// The kicks to try when this piece turns to face `to`.
export function kicksFor(piece, to) {
  // The square looks the same every way round. It never needs to move.
  if (piece.type === 'O') return [[0, 0]];
  const table = piece.type === 'I' ? LONG_TABLE : MAIN_TABLE;
  return table[`${piece.rotation}>${to}`];
}

// Your list for a half turn. It has no left or right to it, so it is one short list of its own.
export const HALF_KICKS = [
  [0, 0], // in place
  [-1, 0], // one up: lying on the floor
  [0, 1], // one right: against the left wall
  [0, -1], // one left: against the right wall
];
