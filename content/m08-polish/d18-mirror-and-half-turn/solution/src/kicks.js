import { collides } from './collision.js';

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

// The same table for a turn the other way: every sideways kick is flipped.
export function mirrorKicks(kicks) {
  return kicks.map(([dRow, dCol]) => [dRow, -dCol]);
}
