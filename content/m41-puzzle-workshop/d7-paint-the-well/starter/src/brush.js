import { BLANK } from './rules.js';

// Rows are strings. Each cell address is a [row, column] pair.
export function paint(rows, cells, ink) {
  // TODO Paint or erase every valid address on a new board.
  return rows.slice();
}

export function lift(rows, hole) {
  // TODO Add a bottom row with one gap. Refuse to push paint off the top.
  return rows.slice();
}
