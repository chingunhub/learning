import { COLS, ROWS } from './config.js';

// The well: ROWS rows, and each row is an array of COLS cells.
// An empty cell holds null. A filled cell holds a colour, such as '#f2a65a'.
export function createGrid() {
  const grid = [];
  for (let row = 0; row < ROWS; row++) {
    // A new array on every pass, so no two rows are the same array.
    grid.push(new Array(COLS).fill(null));
  }
  return grid;
}
