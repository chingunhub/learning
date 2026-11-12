import { expect } from 'expect';
import { COLS, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import * as pieces from '../src/pieces.js';
import * as rotate from '../src/rotate.js';

const T_UP = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const T_RIGHT = [
  [0, 1, 0],
  [0, 1, 1],
  [0, 1, 0],
];
const T_DOWN = [
  [0, 0, 0],
  [1, 1, 1],
  [0, 1, 0],
];
const T_LEFT = [
  [0, 1, 0],
  [1, 1, 0],
  [0, 1, 0],
];
const I_FLAT = [
  [0, 0, 0, 0],
  [1, 1, 1, 1],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
const I_RIGHT = [
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
];
const I_LEFT = [
  [0, 1, 0, 0],
  [0, 1, 0, 0],
  [0, 1, 0, 0],
  [0, 1, 0, 0],
];
const NINE = () => [
  [1, 2, 3],
  [4, 5, 6],
  [7, 8, 9],
];
const BLUE = '#5aa9e6';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const copy = (m) => m.map((row) => [...row]);
const piece = (shape, row, col) => ({ type: 'T', shape: copy(shape), color: BLUE, row, col });
const makeGame = (p, grid = emptyGrid()) => ({ grid, piece: p, dropTimer: 0, dropInterval: 500, lines: 0, over: false });

// ---------- rotateRight ----------

test('rotateRight turns the 1-to-9 matrix clockwise', () => {
  expect(rotate.rotateRight(NINE())).toEqual([
    [7, 4, 1],
    [8, 5, 2],
    [9, 6, 3],
  ]);
}, { hint: 'Row r of the result is column r of the matrix, read from the bottom up: result[r][c] comes from matrix[n - 1 - c][r], where n is matrix.length.' });

test('rotateRight turns the T to point right, then down, then left, then up again', () => {
  const once = rotate.rotateRight(T_UP);
  const twice = rotate.rotateRight(once);
  const thrice = rotate.rotateRight(twice);
  expect(once).toEqual(T_RIGHT);
  expect(twice).toEqual(T_DOWN);
  expect(thrice).toEqual(T_LEFT);
  expect(rotate.rotateRight(thrice)).toEqual(T_UP);
}, { hint: 'Four quarter turns are a full circle. If the first turn points left and not right, you have written the counter-clockwise turn.' });

test('rotateRight works for 4×4 and 2×2', () => {
  expect(rotate.rotateRight(I_FLAT)).toEqual(I_RIGHT);
  expect(rotate.rotateRight([[1, 2], [3, 4]])).toEqual([[3, 1], [4, 2]]);
}, { hint: 'Use matrix.length for the size. A 3 written into the code only works for 3×3 pieces.' });

test('rotateRight returns a new matrix and leaves the old one alone', () => {
  const before = NINE();
  const rows = [...before];
  const after = rotate.rotateRight(before);
  expect(before).toEqual(NINE());
  expect(after).not.toBe(before);
  expect(after.some((row) => rows.includes(row))).toBe(false);
}, { hint: 'Build a new outer array and a new array for each row. Only read from the matrix you were given: never write into it or reuse its rows.' });

// ---------- rotateLeft ----------

test('rotateLeft turns the 1-to-9 matrix counter-clockwise', () => {
  expect(rotate.rotateLeft(NINE())).toEqual([
    [3, 6, 9],
    [2, 5, 8],
    [1, 4, 7],
  ]);
}, { hint: 'Row 0 of the result is the last column of the matrix, read from the top down. Follow the 3 and the 6: as c goes up in the result, the row in the old matrix goes up.' });

test('rotateLeft turns the T to point left, and works for 4×4 and 2×2', () => {
  expect(rotate.rotateLeft(T_UP)).toEqual(T_LEFT);
  expect(rotate.rotateLeft(I_FLAT)).toEqual(I_LEFT);
  expect(rotate.rotateLeft([[1, 2], [3, 4]])).toEqual([[2, 4], [1, 3]]);
}, { hint: 'Counter-clockwise is not the same as upside down, and not a mirror image. Compare your output with the picture in the brief, row by row.' });

test('rotateLeft undoes rotateRight, and three rights make a left', () => {
  expect(rotate.rotateLeft(rotate.rotateRight(NINE()))).toEqual(NINE());
  expect(rotate.rotateRight(rotate.rotateLeft(NINE()))).toEqual(NINE());
  const threeRights = rotate.rotateRight(rotate.rotateRight(rotate.rotateRight(NINE())));
  expect(rotate.rotateLeft(NINE())).toEqual(threeRights);
}, { hint: 'The two turns are opposites. If one of them is right and they do not cancel out, the other one is the one to look at.' });

test('rotateLeft returns a new matrix and leaves the old one alone', () => {
  const before = NINE();
  const rows = [...before];
  const after = rotate.rotateLeft(before);
  expect(before).toEqual(NINE());
  expect(after.some((row) => rows.includes(row))).toBe(false);
}, { hint: 'Same rule as rotateRight: a new outer array, new rows, and nothing written into the matrix you were given.' });

// ---------- tryRotate ----------

test('tryRotate turns the piece clockwise for 1 and returns true', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  expect(gameFile.tryRotate(game, 1)).toBe(true);
  expect(game.piece.shape).toEqual(T_RIGHT);
  gameFile.tryRotate(game, 1);
  expect(game.piece.shape).toEqual(T_DOWN);
}, { hint: 'Add tryRotate(game, direction) to src/game.js and export it. For direction 1 the candidate\'s shape is rotateRight(game.piece.shape). If it fits, it becomes game.piece, and the answer is true.' });

test('tryRotate turns the piece counter-clockwise for -1', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  expect(gameFile.tryRotate(game, -1)).toBe(true);
  expect(game.piece.shape).toEqual(T_LEFT);
}, { hint: 'direction -1 uses rotateLeft.' });

test('a turn changes only the shape', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  gameFile.tryRotate(game, 1);
  expect({ type: game.piece.type, color: game.piece.color, row: game.piece.row, col: game.piece.col }).toEqual({
    type: 'T',
    color: BLUE,
    row: 5,
    col: 3,
  });
}, { hint: 'The turned piece is { ...game.piece, shape: … }. Its row and col are the same as before: the box does not move.' });

test('a turn into the floor is refused, and nothing changes', () => {
  const game = makeGame(piece(T_UP, ROWS - 2, 3)); // lying on the floor
  expect(gameFile.tryRotate(game, 1)).toBe(false);
  expect(game.piece.shape).toEqual(T_UP);
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: ROWS - 2, col: 3 });
}, { hint: 'Ask collides about the turned piece before keeping it. Turned clockwise, this T has a block below the floor, so it stays as it was and the answer is false.' });

test('a turn into a wall is refused', () => {
  const game = makeGame(piece(I_RIGHT, 5, -2)); // standing in the leftmost column
  expect(gameFile.tryRotate(game, 1)).toBe(false);
  expect(gameFile.tryRotate(game, -1)).toBe(false);
  expect(game.piece.shape).toEqual(I_RIGHT);
}, { hint: 'This long piece stands against the left wall. Lying down it would stick out through the wall, so both turns are refused.' });

test('a turn into a block is refused', () => {
  const grid = emptyGrid();
  grid[7][4] = '#f2a65a'; // right where the T's lower block would go
  const game = makeGame(piece(T_UP, 5, 3), grid);
  expect(gameFile.tryRotate(game, 1)).toBe(false);
  expect(game.piece.shape).toEqual(T_UP);
  grid[7][4] = null;
  expect(gameFile.tryRotate(game, 1)).toBe(true);
}, { hint: 'tryRotate passes game.grid to collides, the same way tryMove does.' });

test('turning a piece does not turn the shapes in SHAPES', () => {
  const original = copy(pieces.SHAPES.T);
  const game = makeGame(pieces.createPiece('T'));
  game.piece.row = 5;
  gameFile.tryRotate(game, 1);
  gameFile.tryRotate(game, -1);
  gameFile.tryRotate(game, -1);
  expect(pieces.SHAPES.T).toEqual(original);
  expect(pieces.createPiece('T').shape).toEqual(original);
}, { hint: 'Every T shares the matrix in SHAPES.T. A turn has to build a new matrix and leave that one alone, or every later T starts out turned.' });

test('a turned piece still moves, and stops, like any other', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  gameFile.tryRotate(game, 1); // pointing right: blocks in columns 4 and 5
  for (let i = 0; i < 20; i++) gameFile.tryMove(game, 0, -1);
  expect(game.piece.col).toBe(-1); // its box pokes into the wall; its blocks are in columns 0 and 1
  for (let i = 0; i < 30; i++) gameFile.tryMove(game, 1, 0);
  expect(game.piece.row).toBe(ROWS - 3);
}, { hint: 'Nothing new is needed here if tryMove and collides are as they were: they read whatever matrix the piece holds.' });

// ---------- handleKey ----------

test('ArrowUp and x turn the piece clockwise', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  input.handleKey(game, 'ArrowUp');
  expect(game.piece.shape).toEqual(T_RIGHT);
  input.handleKey(game, 'x');
  expect(game.piece.shape).toEqual(T_DOWN);
}, { hint: 'In src/input.js, \'ArrowUp\' and \'x\' both ask for tryRotate(game, 1).' });

test('z turns the piece counter-clockwise', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  input.handleKey(game, 'z');
  expect(game.piece.shape).toEqual(T_LEFT);
}, { hint: '\'z\' asks for tryRotate(game, -1).' });

test('the arrow keys still move, and other keys still do nothing', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  input.handleKey(game, 'ArrowLeft');
  input.handleKey(game, 'ArrowDown');
  for (const key of ['a', ' ', 'Enter', 'arrowup', 'Shift']) input.handleKey(game, key);
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: 6, col: 2 });
  expect(game.piece.shape).toEqual(T_UP);
}, { hint: 'Add the three new keys beside the old ones. Nothing about left, right and down changes.' });

test('the keys cannot turn a piece into the floor', () => {
  const game = makeGame(piece(T_UP, ROWS - 2, 3));
  input.handleKey(game, 'ArrowUp');
  input.handleKey(game, 'z');
  expect(game.piece.shape).toEqual(T_UP);
}, { hint: 'handleKey should not rotate the shape itself. Send every turn through tryRotate.' });
