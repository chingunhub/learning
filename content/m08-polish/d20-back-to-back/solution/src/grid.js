import { COLS, ROWS } from './config.js';
import { pieceCells } from './pieces.js';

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

// Make the piece part of the well: write its colour into each cell it covers.
export function lockPiece(grid, piece) {
  for (const { row, col } of pieceCells(piece)) {
    // A cell above the top has no row in the grid to be written into.
    if (row < 0) continue;
    grid[row][col] = piece.color;
  }
}

// Remove every full row, add an empty row on top for each, and say how many there were.
export function clearRows(grid) {
  let cleared = 0;
  // Top to bottom: removing a row only shifts the rows above it, and those are already checked.
  for (let row = 0; row < grid.length; row++) {
    if (grid[row].every((cell) => cell !== null)) {
      grid.splice(row, 1);
      // A new array each time, never one shared row.
      grid.unshift(new Array(COLS).fill(null));
      cleared += 1;
    }
  }
  return cleared;
}

// The indexes of the rows that are full, from the top down. An empty list if none is.
export function fullRows(grid) {
  const rows = [];
  for (let row = 0; row < grid.length; row++) {
    if (grid[row].every((cell) => cell !== null)) rows.push(row);
  }
  return rows;
}

// Is the well completely empty?
export function isEmptyGrid(grid) {
  return grid.every((row) => row.every((cell) => cell === null));
}
