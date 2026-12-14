import { expect } from 'expect';
import { collides } from '../src/collision.js';
import { COLS, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as kicks from '../src/kicks.js';
import { createPiece, SHAPES } from '../src/pieces.js';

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
// Standing, in the third column of its box.
const I_RIGHT = [
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
];
// Standing, in the second column of its box.
const I_LEFT = [
  [0, 1, 0, 0],
  [0, 1, 0, 0],
  [0, 1, 0, 0],
  [0, 1, 0, 0],
];
const BLUE = '#5aa9e6';
const BLOCK = '#f2a65a';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const copy = (m) => m.map((row) => [...row]);
const piece = (shape, row, col) => ({ type: 'T', shape: copy(shape), color: BLUE, row, col });
const makeGame = (p, grid = emptyGrid()) => ({ grid, piece: p, dropTimer: 0, dropInterval: 500, lines: 0, over: false });
const at = (p) => (p ? { row: p.row, col: p.col } : p);
/** The cells of the well a piece covers, sorted, as text. Says where it ended up whichever way it got there. */
const cells = (p) =>
  p.shape
    .flatMap((line, r) => line.map((v, c) => (v ? `${p.row + r},${p.col + c}` : null)))
    .filter(Boolean)
    .sort()
    .join(' ');

// ---------- findKick ----------

test('findKick returns the piece where it is, when it fits there', () => {
  const found = kicks.findKick(emptyGrid(), piece(T_UP, 5, 3), [[0, 0], [0, -1]]);
  expect(at(found)).toEqual({ row: 5, col: 3 });
  expect(found.shape).toEqual(T_UP);
}, { hint: 'Go through kicks in order. For each [dRow, dCol], make the piece moved by that much and ask collides. The first one that does not collide is the answer: return it.' });

test('findKick moves the piece by the first entry that fits', () => {
  const grid = emptyGrid();
  grid[6][5] = BLOCK; // in the way of the T where it is
  const found = kicks.findKick(grid, piece(T_UP, 5, 3), [[0, 0], [0, -1], [0, 1]]);
  expect(at(found)).toEqual({ row: 5, col: 2 });
}, { hint: 'In place collides here, so the next entry is tried: [0, -1] is no rows and one column left.' });

test('findKick reads each entry as [rows, columns]', () => {
  const grid = emptyGrid();
  grid[6][5] = BLOCK;
  expect(at(kicks.findKick(grid, piece(T_UP, 5, 3), [[0, 0], [-1, 0]]))).toEqual({ row: 4, col: 3 });
  expect(at(kicks.findKick(grid, piece(T_UP, 5, 3), [[0, 0], [2, -3]]))).toEqual({ row: 7, col: 0 });
}, { hint: 'The first number of an entry is added to row, and the second to col. [-1, 0] is one row up.' });

test('findKick takes the first fit, not the last', () => {
  const grid = emptyGrid();
  grid[6][5] = BLOCK;
  const leftFirst = kicks.findKick(grid, piece(T_UP, 5, 3), [[0, 0], [0, -1], [-1, 0]]);
  const upFirst = kicks.findKick(grid, piece(T_UP, 5, 3), [[0, 0], [-1, 0], [0, -1]]);
  expect(at(leftFirst)).toEqual({ row: 5, col: 2 });
  expect(at(upFirst)).toEqual({ row: 4, col: 3 });
}, { hint: 'Both a left kick and an up kick fit here. Whichever comes first in the list wins, so return as soon as one fits.' });

test('findKick skips every entry that collides', () => {
  const p = piece(T_UP, 5, 0); // against the left wall
  const found = kicks.findKick(emptyGrid(), { ...p, col: -1 }, [[0, 0], [0, -1], [0, -2], [0, 1]]);
  expect(at(found)).toEqual({ row: 5, col: 0 });
}, { hint: 'The piece is in the wall where it is, and one and two columns left are worse. Keep going down the list until one fits.' });

test('findKick returns null when nothing fits', () => {
  const grid = emptyGrid();
  for (let row = 4; row < 9; row++) grid[row].fill(BLOCK);
  expect(kicks.findKick(grid, piece(T_UP, 5, 3), [[0, 0], [0, -1], [0, 1], [-1, 0]])).toBe(null);
  expect(kicks.findKick(emptyGrid(), piece(T_UP, 5, 3), [])).toBe(null);
}, { hint: 'After the loop, nothing fitted: return null. An empty list never enters the loop, so it ends up there too.' });

test('findKick uses the list it is given, not KICKS', () => {
  const grid = emptyGrid();
  grid[6][5] = BLOCK;
  expect(kicks.findKick(grid, piece(T_UP, 5, 3), [[0, 0]])).toBe(null);
  expect(at(kicks.findKick(grid, piece(T_UP, 5, 3), [[0, 3]]))).toEqual({ row: 5, col: 6 });
}, { hint: 'Loop over the parameter kicks. KICKS is only one of the lists this function might be handed.' });

test('findKick changes neither the piece nor the list', () => {
  const grid = emptyGrid();
  grid[6][5] = BLOCK;
  const p = piece(T_UP, 5, 3);
  const list = [[0, 0], [0, -1]];
  const found = kicks.findKick(grid, p, list);
  expect(p).toEqual(piece(T_UP, 5, 3));
  expect(list).toEqual([[0, 0], [0, -1]]);
  expect(found).not.toBe(p);
  expect({ type: found.type, color: found.color }).toEqual({ type: 'T', color: BLUE });
}, { hint: 'Build a new object for each spot you try: { ...piece, row: …, col: … }. The piece you were given keeps its own row and col.' });

// ---------- KICKS ----------

test('KICKS is a list of [dRow, dCol] pairs that starts in place', () => {
  expect(Array.isArray(kicks.KICKS)).toBe(true);
  expect(kicks.KICKS[0]).toEqual([0, 0]);
  expect(kicks.KICKS.every((k) => Array.isArray(k) && k.length === 2 && k.every(Number.isInteger))).toBe(true);
}, { hint: 'Every entry is an array of two whole numbers, and [0, 0] comes first so that a piece with room is not moved.' });

// ---------- tryRotate with your table ----------

test('a piece with room turns without moving', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  expect(gameFile.tryRotate(game, 1)).toBe(true);
  expect(game.piece.shape).toEqual(T_RIGHT);
  expect(at(game.piece)).toEqual({ row: 5, col: 3 });
  expect(gameFile.tryRotate(game, -1)).toBe(true);
  expect(at(game.piece)).toEqual({ row: 5, col: 3 });
}, { hint: 'tryRotate builds the turned piece as before, then hands it to findKick with KICKS. With [0, 0] first, a piece in open space stays where it is.' });

test('a T lying on the floor stands up, one row higher', () => {
  for (const [direction, shape] of [[1, T_RIGHT], [-1, T_LEFT]]) {
    const game = makeGame(piece(T_UP, ROWS - 2, 3));
    expect(gameFile.tryRotate(game, direction)).toBe(true);
    expect(game.piece.shape).toEqual(shape);
    expect(at(game.piece)).toEqual({ row: ROWS - 3, col: 3 });
  }
}, { hint: 'Turned in place, one block is below the floor, and moving sideways does not help. Your table needs [-1, 0], and tryRotate has to keep the piece findKick returns, with its new row.' });

test('a T against the left wall turns, one column to the right', () => {
  const game = makeGame(piece(T_RIGHT, 5, -1)); // its blocks are in columns 0 and 1
  expect(gameFile.tryRotate(game, 1)).toBe(true);
  expect(game.piece.shape).toEqual(T_DOWN);
  expect(cells(game.piece)).toBe(cells(piece(T_DOWN, 5, 0)));
}, { hint: 'Turned in place, the T would have a block in column -1. Your table needs [0, 1], somewhere before any entry that would also fit here.' });

test('a T against the right wall turns, one column to the left', () => {
  const game = makeGame(piece(T_LEFT, 5, COLS - 2)); // its blocks are in the last two columns
  expect(gameFile.tryRotate(game, 1)).toBe(true);
  expect(game.piece.shape).toEqual(T_UP);
  expect(cells(game.piece)).toBe(cells(piece(T_UP, 5, COLS - 3)));
}, { hint: 'The mirror image of the last test. Your table needs [0, -1].' });

test('the long piece standing in the first column lies down', () => {
  const game = makeGame(piece(I_RIGHT, 5, -2)); // its blocks are in column 0
  expect(gameFile.tryRotate(game, 1)).toBe(true);
  expect(game.piece.col).toBe(0);
  expect(game.piece.row).toBe(5);
}, { hint: 'Lying down in place, two of its cells are outside the left wall. One column is not enough: your table needs [0, 2], after [0, 1].' });

test('the long piece standing in the last column lies down', () => {
  const game = makeGame(piece(I_LEFT, 5, COLS - 2)); // its blocks are in the last column
  expect(gameFile.tryRotate(game, -1)).toBe(true);
  expect(game.piece.col).toBe(COLS - 4);
  expect(game.piece.row).toBe(5);
}, { hint: 'Two of its cells would be outside the right wall. Your table needs [0, -2], after [0, -1].' });

test('the long piece lying on the floor stands up', () => {
  const game = makeGame(piece(I_FLAT, ROWS - 2, 3)); // its blocks are in the bottom row
  expect(gameFile.tryRotate(game, 1)).toBe(true);
  expect(game.piece.shape).toEqual(I_RIGHT);
  expect(cells(game.piece)).toBe(cells(piece(I_RIGHT, ROWS - 4, 3)));
}, { hint: 'Standing up in place, two of its cells are below the floor, so one row up is not enough. Your table needs [-2, 0], after [-1, 0].' });

test('a deep shaft uses the first fit from your own table, or refuses the turn', () => {
  const grid = emptyGrid();
  for (let row = 8; row < ROWS; row++) {
    grid[row].fill(BLOCK);
    grid[row][4] = null;
  }
  for (const direction of [1, -1]) {
    const initial = piece(I_RIGHT, ROWS - 4, 2);
    const game = makeGame(initial, grid);
    const flat = direction === 1 ? [...I_FLAT].reverse() : I_FLAT;
    const expected = kicks.KICKS
      .map(([dr, dc]) => piece(flat, initial.row + dr, initial.col + dc))
      .find((candidate) => !collides(grid, candidate));
    expect(gameFile.tryRotate(game, direction)).toBe(Boolean(expected));
    expect(game.piece.shape).toEqual(expected?.shape ?? I_RIGHT);
    expect(at(game.piece)).toEqual(expected ? at(expected) : { row: ROWS - 4, col: 2 });
  }
}, { hint: 'Try the offsets you chose in order. A small kick leaves this shaft blocked. A large enough upward kick can lift the long piece out.' });

test('a kicked piece keeps its type and colour, and SHAPES is untouched', () => {
  const originalShape = copy(SHAPES.T);
  const game = makeGame({ ...createPiece('T'), row: ROWS - 2, col: 3, color: BLUE });
  gameFile.tryRotate(game, 1);
  expect({ type: game.piece.type, color: game.piece.color }).toEqual({ type: 'T', color: BLUE });
  expect(SHAPES.T).toEqual(originalShape);
  expect(game.grid).toEqual(emptyGrid());
}, { hint: 'Give the turned piece a fresh matrix. Its type and colour stay the same, and the next T still needs its original shape.' });
