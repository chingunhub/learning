import { collides } from '../engine/collision.js';
import { pieceCells } from '../engine/pieces.js';

export function inDanger(grid) {
  return grid.slice(0, 3).some((row) => row.some((cell) => cell !== null));
}

export function rescue(game) {
  if (!game.over) return false;
  const candidate = { ...game.piece, row: game.piece.row - 1 };
  if (collides(game.grid, candidate)) return false;
  if (!pieceCells(candidate).some((cell) => cell.row >= 0)) return false;
  game.piece = candidate;
  game.over = false;
  return true;
}
