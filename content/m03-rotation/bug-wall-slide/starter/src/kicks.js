import { collides } from './collision.js';

export const KICKS = [
  [0, 0],
  [0, -1],
  [0, 1],
  [-1, 0],
  [0, -2],
  [0, 2],
  [-2, 0],
];

export function findKick(grid, piece, kicks) {
  for (const [dCol, dRow] of kicks) {
    const moved = { ...piece, row: piece.row + dRow, col: piece.col + dCol };
    if (!collides(grid, moved)) return moved;
  }
  return null;
}
