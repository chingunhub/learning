import { expect } from 'expect';
import { fakeContext } from '@blockfall/kit';
import { CELL, COLORS } from '../src/config.js';
import * as pieces from '../src/pieces.js';
import * as render from '../src/render.js';

const centre = (col, row) => [col * CELL + CELL / 2, row * CELL + CELL / 2];
const at = (ctx, [x, y]) => ctx.colorAt(x, y);
const sorted = (cells) => {
  if (!Array.isArray(cells)) throw new Error('pieceCells should return an array of { row, col } cells. It returned: ' + String(cells));
  return [...cells].sort((a, b) => a.row - b.row || a.col - b.col);
};
const drawPiece = (ctx, piece) => {
  if (typeof render.drawPiece !== 'function') throw new Error('drawPiece is not exported from src/render.js yet.');
  render.drawPiece(ctx, piece);
};
const TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

const T = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const I = [
  [0, 0, 0, 0],
  [1, 1, 1, 1],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
const PICTURES = {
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
const SIZES = { I: 4, O: 2, T: 3, S: 3, Z: 3, J: 3, L: 3 };

test('every shape is a square matrix of the right size', () => {
  for (const type of TYPES) {
    const shape = pieces.SHAPES[type];
    expect({ type, isArray: Array.isArray(shape) }).toEqual({ type, isArray: true });
    expect({ type, rows: shape.length }).toEqual({ type, rows: SIZES[type] });
    for (const row of shape) expect({ type, cols: row.length }).toEqual({ type, cols: SIZES[type] });
  }
}, { hint: 'A 3×3 box is three inner arrays of three numbers each, including a row of zeros where the picture is empty. O is 2×2.' });

test('every shape has exactly four blocks', () => {
  for (const type of TYPES) {
    const blocks = pieces.SHAPES[type].flat().filter((n) => n === 1).length;
    expect({ type, blocks }).toEqual({ type, blocks: 4 });
  }
}, { hint: 'Count the 1s in each matrix. Every piece is four blocks; everything else is 0.' });

for (const [type, picture] of Object.entries(PICTURES)) {
  test(`SHAPES.${type} matches its picture`, () => {
    expect(pieces.SHAPES[type]).toEqual(picture);
  }, { hint: `Compare your ${type} with the picture in the brief, one row at a time, top row first. Each inner array is one row, read left to right.` });
}

test('createPiece returns the type, its shape and its colour', () => {
  const piece = pieces.createPiece('T');
  expect(typeof piece).toBe('object');
  expect(piece.type).toBe('T');
  expect(piece.shape).toEqual(T);
  expect(piece.color).toBe(COLORS.T);
  expect(pieces.createPiece('I').color).toBe(COLORS.I);
  expect(pieces.createPiece('I').shape).toEqual(I);
}, { hint: 'Return an object. The shape and the colour are both looked up by the type: SHAPES[type] and COLORS[type].' });

test('a new piece starts in the top row', () => {
  for (const type of ['T', 'I']) expect(pieces.createPiece(type)?.row).toBe(0);
}, { hint: 'row is where the top of the box sits. A new piece starts at the very top.' });

test('a new piece is centred', () => {
  expect(pieces.createPiece('T')?.col).toBe(3);
  expect(pieces.createPiece('I')?.col).toBe(3);
}, { hint: 'The well is COLS wide and the box is shape.length wide. Split what is left over in two and round down with Math.floor.' });

test('the 2-wide O is centred too', () => {
  expect(pieces.createPiece('O')?.col).toBe(4);
  expect(pieces.createPiece('L')?.col).toBe(3);
}, { hint: 'The width has to come from the piece\'s own matrix, not a fixed 3.' });

test('each new piece has its own position', () => {
  const first = pieces.createPiece('T');
  expect(typeof first).toBe('object');
  first.row = 9;
  first.col = 0;
  const second = pieces.createPiece('T');
  expect(second.row).toBe(0);
  expect(second.col).toBe(3);
}, { hint: 'Return a new object on every call.' });

test('pieceCells lists the four cells of a T', () => {
  const cells = pieces.pieceCells({ type: 'T', shape: T, color: COLORS.T, row: 2, col: 3 });
  expect(Array.isArray(cells)).toBe(true);
  expect(sorted(cells)).toEqual([
    { row: 2, col: 4 },
    { row: 3, col: 3 },
    { row: 3, col: 4 },
    { row: 3, col: 5 },
  ]);
}, { hint: 'Visit every entry of the matrix. For each 1 at shape[r][c], the cell is { row: piece.row + r, col: piece.col + c }.' });

test('pieceCells skips the zeros', () => {
  const cells = pieces.pieceCells({ type: 'I', shape: I, color: COLORS.I, row: 0, col: 3 });
  expect(sorted(cells)).toEqual([
    { row: 1, col: 3 },
    { row: 1, col: 4 },
    { row: 1, col: 5 },
    { row: 1, col: 6 },
  ]);
}, { hint: 'Only a 1 makes a cell. The I has sixteen entries and four blocks, all in the second row of its box.' });

test('pieceCells follows the piece wherever it is', () => {
  const cells = pieces.pieceCells({ type: 'T', shape: T, color: COLORS.T, row: 17, col: -1 });
  expect(sorted(cells)).toEqual([
    { row: 17, col: 0 },
    { row: 18, col: -1 },
    { row: 18, col: 0 },
    { row: 18, col: 1 },
  ]);
}, { hint: 'No clamping here: a piece hanging over the left wall really does have a cell in column -1. Just add the position.' });

test('pieceCells reads the piece\'s own shape', () => {
  const corner = [
    [1, 1],
    [1, 0],
  ];
  const cells = pieces.pieceCells({ type: 'T', shape: corner, color: COLORS.T, row: 5, col: 5 });
  expect(sorted(cells)).toEqual([
    { row: 5, col: 5 },
    { row: 5, col: 6 },
    { row: 6, col: 5 },
  ]);
}, { hint: 'Use piece.shape, not SHAPES[piece.type]. Once pieces rotate, a piece\'s matrix is no longer the one it started with.' });

test('drawPiece is exported from src/render.js', () => {
  expect(typeof render.drawPiece).toBe('function');
}, { hint: 'Add export function drawPiece(ctx, piece) to src/render.js.' });

test('drawPiece paints the piece\'s cells in its colour', () => {
  const ctx = fakeContext();
  drawPiece(ctx, { type: 'T', shape: T, color: COLORS.T, row: 2, col: 3 });
  for (const [row, col] of [[2, 4], [3, 3], [3, 4], [3, 5]]) expect(at(ctx, centre(col, row))).toBe(COLORS.T);
}, { hint: 'For each cell from pieceCells(piece), call drawCell with piece.color. drawCell takes the column before the row.' });

test('drawPiece paints nothing else', () => {
  const ctx = fakeContext();
  drawPiece(ctx, { type: 'T', shape: T, color: COLORS.T, row: 2, col: 3 });
  expect(at(ctx, centre(4, 2))).toBe(COLORS.T);
  // The empty corners of the box, the empty bottom row, and a cell far away.
  for (const [row, col] of [[2, 3], [2, 5], [4, 3], [4, 4], [4, 5], [10, 0]]) expect(at(ctx, centre(col, row))).toBe(null);
}, { hint: 'Only the 1s are painted. drawPiece must not draw the well or the zeros of the matrix.' });

test('drawPiece draws the piece where it is now', () => {
  const ctx = fakeContext();
  const piece = { type: 'O', shape: PICTURES.O, color: COLORS.O, row: 18, col: 8 };
  drawPiece(ctx, piece);
  for (const [row, col] of [[18, 8], [18, 9], [19, 8], [19, 9]]) expect(at(ctx, centre(col, row))).toBe(COLORS.O);
  expect(at(ctx, centre(4, 0))).toBe(null);
}, { hint: 'Use the piece that was passed in: its shape, its colour, its row and col.' });
