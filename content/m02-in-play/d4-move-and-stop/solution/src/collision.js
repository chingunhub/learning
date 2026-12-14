import { COLS } from './config.js';
import { pieceCells } from './pieces.js';

// Is this piece somewhere it can't be? True when any one of its cells is past a
// wall, below the floor, or on a cell of the well that is already filled.
export function collides(grid, piece) {
  for (const { row, col } of pieceCells(piece)) {
    // The walls and the floor first, so the grid is only ever read inside the well.
    if (col < 0 || col >= COLS || row >= grid.length) return true;
    // Above the top is open sky: nothing to hit, and no row of the grid to read.
    if (row < 0) continue;
    if (grid[row][col] !== null) return true;
  }
  return false;
}
