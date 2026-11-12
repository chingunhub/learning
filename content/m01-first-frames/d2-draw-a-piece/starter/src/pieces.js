import { COLORS, COLS } from './config.js';

// Each shape is a square matrix: 1 is a block, 0 is empty space.
// Read it like the well: SHAPES.T[row][col].
export const SHAPES = {
  T: [
    [0, 1, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  I: [
    [0, 0, 0, 0],
    [1, 1, 1, 1],
    [0, 0, 0, 0],
    [0, 0, 0, 0],
  ],
  // TODO: write the other five from the picture in the brief.
  O: [],
  S: [],
  Z: [],
  J: [],
  L: [],
};

// A new piece of the given type, at the top of the well, in the middle.
export function createPiece(type) {
  // TODO: return { type, shape, color, row, col }
}

// The cells of the well this piece covers: one { row, col } for each 1 in its matrix.
export function pieceCells(piece) {
  // TODO
}
