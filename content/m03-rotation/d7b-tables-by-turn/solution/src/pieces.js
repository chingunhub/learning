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
  O: [
    [1, 1],
    [1, 1],
  ],
  S: [
    [0, 1, 1],
    [1, 1, 0],
    [0, 0, 0],
  ],
  Z: [
    [1, 1, 0],
    [0, 1, 1],
    [0, 0, 0],
  ],
  J: [
    [1, 0, 0],
    [1, 1, 1],
    [0, 0, 0],
  ],
  L: [
    [0, 0, 1],
    [1, 1, 1],
    [0, 0, 0],
  ],
};

// A new piece of the given type, at the top of the well, in the middle.
export function createPiece(type) {
  const shape = SHAPES[type];
  return {
    type,
    shape,
    color: COLORS[type],
    rotation: 0, // which way it faces: 0 as it starts, then 1, 2, 3 going clockwise
    row: 0,
    // The columns the box doesn't use, split in two. Rounded down when they don't split evenly.
    col: Math.floor((COLS - shape.length) / 2),
  };
}

// The cells of the well this piece covers: one { row, col } for each 1 in its matrix.
export function pieceCells(piece) {
  const cells = [];
  for (let r = 0; r < piece.shape.length; r++) {
    for (let c = 0; c < piece.shape[r].length; c++) {
      // Local position in the matrix + the piece's position = position in the well.
      if (piece.shape[r][c]) cells.push({ row: piece.row + r, col: piece.col + c });
    }
  }
  return cells;
}
