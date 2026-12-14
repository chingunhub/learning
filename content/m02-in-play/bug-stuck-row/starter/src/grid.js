import { COLS, ROWS } from './config.js';
import { pieceCells } from './pieces.js';

export function createGrid() {
  const grid = [];
  for (let row = 0; row < ROWS; row++) {
    grid.push(new Array(COLS).fill(null));
  }
  return grid;
}

export function lockPiece(grid, piece) {
  for (const { row, col } of pieceCells(piece)) {
    if (row < 0) continue;
    grid[row][col] = piece.color;
  }
}

export function clearRows(grid) {
  let cleared = 0;
  for (let row = grid.length - 1; row >= 0; row--) {
    if (grid[row].every((cell) => cell !== null)) {
      grid.splice(row, 1);
      grid.unshift(new Array(COLS).fill(null));
      cleared += 1;
    }
  }
  return cleared;
}
