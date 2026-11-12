import { COLS, ROWS } from './config.js';
import { pieceCells } from './pieces.js';

// Is this piece somewhere it can't be? True when any one of its cells is past a
// wall, below the floor, or on a cell of the well that is already filled.
export function collides(grid, piece) {
  // TODO: look at each cell of the piece. One bad cell is enough for true.
  // If none of them is bad, the answer is false.
}
