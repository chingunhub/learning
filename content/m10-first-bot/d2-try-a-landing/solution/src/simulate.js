import { collides, dropDistance } from '../engine/collision.js';
import { clearRows, lockPiece } from '../engine/grid.js';

export function simulateDrop(grid, piece) {
  if (collides(grid, piece)) return null;
  const landed = { ...piece, row: piece.row + dropDistance(grid, piece) };
  const after = grid.map((row) => row.slice());
  lockPiece(after, landed);
  const cleared = clearRows(after);
  return { grid: after, piece: landed, cleared };
}
