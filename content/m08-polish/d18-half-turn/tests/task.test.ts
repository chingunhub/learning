import { expect } from 'expect';
import { COLS, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import * as kicks from '../src/kicks.js';
import * as pieces from '../src/pieces.js';
import { createRandom } from '../src/random.js';
import * as rotate from '../src/rotate.js';

const BLOCK = '#f2a65a';
const B = ROWS - 1;

/** A well from text: the lines are its bottom rows, '#' is a block. */
function well(lines = []) {
  const grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
  lines.forEach((line, i) => [...line].forEach((ch, col) => ch === '#' && (grid[ROWS - lines.length + i][col] = BLOCK)));
  return grid;
}
/** The matrix of this piece at this facing. */
function shapeOf(type, facing) {
  let shape = pieces.SHAPES[type];
  for (let i = 0; i < facing; i++) shape = rotate.rotateRight(shape);
  return shape;
}
/** A piece of this type, turned clockwise to this facing, at this place. */
const make = (type, facing, row, col) => ({ ...pieces.createPiece(type), shape: shapeOf(type, facing), rotation: facing, row, col });

function makeGame(piece, grid = well()) {
  const game = gameFile.createGame(createRandom(41));
  gameFile.startGame(game);
  game.grid = grid;
  game.piece = piece;
  return game;
}
/** Turn the piece and say what happened. */
function turn(game, direction) {
  const before = game.piece;
  const ok = gameFile.tryRotate(game, direction);
  return { ok, facing: game.piece.rotation, kick: [game.piece.row - before.row, game.piece.col - before.col] };
}

// ---------- HALF_KICKS ----------

test('HALF_KICKS is a short list of small kicks that starts in place', () => {
  expect(Array.isArray(kicks.HALF_KICKS)).toBe(true);
  expect(kicks.HALF_KICKS[0]).toEqual([0, 0]);
  expect(kicks.HALF_KICKS.every((k) => Array.isArray(k) && k.length === 2 && k.every(Number.isInteger))).toBe(true);
  expect(kicks.HALF_KICKS.length).toBeLessThanOrEqual(8);
}, { hint: 'Export HALF_KICKS from src/kicks.js: a list of [dRow, dCol] pairs, with [0, 0] first so that a piece with room is not moved.' });

test('nothing in HALF_KICKS reaches down, or further than one cell', () => {
  for (const [dRow, dCol] of kicks.HALF_KICKS) {
    expect(dRow).toBeLessThanOrEqual(0);
    expect(Math.abs(dRow)).toBeLessThanOrEqual(1);
    expect(Math.abs(dCol)).toBeLessThanOrEqual(1);
  }
}, { hint: 'A half turn is a convenience, not a trick. One up, one left, one right is all it needs.' });

// ---------- the half turn ----------

test('direction 2 turns a piece to the opposite facing, in place', () => {
  for (const type of ['T', 'S', 'Z', 'J', 'L', 'I']) {
    for (let from = 0; from < 4; from++) {
      const game = makeGame(make(type, from, 6, 3));
      expect(turn(game, 2)).toEqual({ ok: true, facing: (from + 2) % 4, kick: [0, 0] });
      expect(game.piece.shape).toEqual(shapeOf(type, (from + 2) % 4));
    }
  }
}, { hint: 'For direction 2: the turned matrix is rotateRight(rotateRight(game.piece.shape)), and the new facing comes from the same line as before, which already works for a direction of 2.' });

test('two half turns bring the piece back', () => {
  const game = makeGame(make('S', 1, 6, 3));
  gameFile.tryRotate(game, 2);
  expect(game.piece.rotation).toBe(3);
  gameFile.tryRotate(game, 2);
  expect(game.piece.rotation).toBe(1);
  expect(game.piece.shape).toEqual(shapeOf('S', 1));
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: 6, col: 3 });
}, { hint: 'Four quarter turns are a full circle, so two half turns are too.' });

test('a half turn does not need the quarter-turned position to be free', () => {
  // A tunnel two rows high. A long piece lying in its upper row can't stand up, and can flip over.
  const game = makeGame(make('I', 0, B - 3, 3), well(['##########', '..........', '..........', '##########']));
  expect(turn(game, 1).ok).toBe(false);
  expect(turn(game, -1).ok).toBe(false);
  expect(turn(game, 2)).toEqual({ ok: true, facing: 2, kick: [0, 0] });
}, { hint: 'Turn the matrix twice, then try that result once. Calling tryRotate twice would stop at the quarter turn, which has no room here.' });

test('a half turn searches your list once', () => {
  // The same tunnel, one row high: the flipped piece would be in the floor of it, and one row up is where it started.
  const game = makeGame(make('I', 0, B - 2, 3), well(['##########', '..........', '##########']));
  const result = turn(game, 2);
  expect(result.ok).toBe(true);
  expect(result.facing).toBe(2);
  expect(result.kick).toEqual([-1, 0]);
}, { hint: 'When the half-turned piece does not fit in place, findKick tries the rest of HALF_KICKS. Here only one row up fits.' });

test('a piece lying on the floor makes a half turn, one row higher', () => {
  expect(turn(makeGame(make('T', 0, B - 1, 3)), 2)).toEqual({ ok: true, facing: 2, kick: [-1, 0] });
  expect(turn(makeGame(make('I', 0, B - 1, 3)), 2)).toEqual({ ok: true, facing: 2, kick: [-1, 0] });
}, { hint: 'Half-turned in place, a flat piece has blocks below the floor, and moving sideways does not help. Your list needs [-1, 0].' });

test('a piece against the left wall makes a half turn, one column right', () => {
  expect(turn(makeGame(make('T', 1, 6, -1)), 2)).toEqual({ ok: true, facing: 3, kick: [0, 1] });
  expect(turn(makeGame(make('I', 1, 6, -2)), 2)).toEqual({ ok: true, facing: 3, kick: [0, 1] });
}, { hint: 'Half-turned in place, the piece would have a block outside the left wall. Your list needs [0, 1], before any entry that would also fit here.' });

test('a piece against the right wall makes a half turn, one column left', () => {
  expect(turn(makeGame(make('T', 3, 6, COLS - 2)), 2)).toEqual({ ok: true, facing: 1, kick: [0, -1] });
  expect(turn(makeGame(make('I', 3, 6, COLS - 2)), 2)).toEqual({ ok: true, facing: 1, kick: [0, -1] });
}, { hint: 'The mirror image of the last test. Your list needs [0, -1].' });

test('a half turn with nowhere to go is refused, and nothing changes', () => {
  // Solid from row 8 down, with one T-shaped pocket at the very bottom and a T pointing down in it.
  const grid = well();
  for (let row = 8; row < ROWS; row++) grid[row].fill(BLOCK);
  for (const [row, col] of [[B - 1, 3], [B - 1, 4], [B - 1, 5], [B, 4]]) grid[row][col] = null;
  const game = makeGame(make('T', 2, B - 2, 3), grid);
  expect(turn(game, 2)).toEqual({ ok: false, facing: 2, kick: [0, 0] });
  expect(game.piece.shape).toEqual(shapeOf('T', 2));
}, { hint: 'When findKick returns null, tryRotate returns false and game.piece is left alone, whichever direction was asked for.' });

test('a half turn does not twist a piece down into a pocket', () => {
  // The triple-twist set-up from step 8. A quarter turn drops in; a half turn must not.
  const lines = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
  const game = makeGame(make('T', 0, B - 4, 2), well(lines));
  const result = turn(game, 2);
  expect(game.piece.row).toBeLessThanOrEqual(B - 4);
  if (result.ok) expect(result.facing).toBe(2);
}, { hint: 'A half turn uses HALF_KICKS, which has nothing that moves a piece down. Do not hand it one of the quarter-turn lists.' });

test('the square makes a half turn and stays where it is', () => {
  const game = makeGame(make('O', 0, B - 1, 0));
  expect(turn(game, 2)).toEqual({ ok: true, facing: 2, kick: [0, 0] });
}, { hint: 'The square fits in place at every facing, and [0, 0] is first in your list.' });

// ---------- quarter turns are untouched ----------

test('quarter turns still use the tables from step 8', () => {
  expect(turn(makeGame(make('T', 0, B - 1, 3)), 1)).toEqual({ ok: true, facing: 1, kick: [-1, -1] });
  expect(turn(makeGame(make('T', 0, B - 1, 3)), -1)).toEqual({ ok: true, facing: 3, kick: [-1, 1] });
  const lines = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
  expect(turn(makeGame(make('T', 0, B - 4, 2), well(lines)), -1)).toEqual({ ok: true, facing: 3, kick: [2, 1] });
}, { hint: 'Directions 1 and -1 keep kicksFor(game.piece, to). Only direction 2 uses HALF_KICKS.' });

test('the tables are not changed by a half turn', () => {
  const before = JSON.stringify([kicks.MAIN_TABLE, kicks.LONG_TABLE, kicks.HALF_KICKS]);
  const game = makeGame(make('T', 0, B - 1, 3));
  gameFile.tryRotate(game, 2);
  gameFile.tryRotate(game, 2);
  gameFile.tryRotate(game, 1);
  expect(JSON.stringify([kicks.MAIN_TABLE, kicks.LONG_TABLE, kicks.HALF_KICKS])).toBe(before);
}, { hint: 'Turning only reads the lists.' });

// ---------- a half turn is a turn ----------

test('a half turn counts as a turn everywhere else', () => {
  const game = makeGame(make('T', 0, B - 1, 3));
  for (let t = 0; t < 200; t += 10) gameFile.update(game, 10); // resting: the lock timer is running
  gameFile.tryRotate(game, 2);
  expect({ lastTurn: game.lastTurn, lockTimer: game.lockTimer, lockResets: game.lockResets }).toEqual({ lastTurn: true, lockTimer: 0, lockResets: 1 });
  expect({ type: game.piece.type, color: game.piece.color }).toEqual({ type: 'T', color: pieces.createPiece('T').color });
}, { hint: 'Only the matrix and the list differ between the three directions. What happens after a turn has worked is the same code for all of them.' });

// ---------- the key ----------

test('the a key turns the piece half-way round', () => {
  const game = makeGame(make('T', 0, 6, 3));
  input.handleKey(game, 'a');
  expect(game.piece.rotation).toBe(2);
  expect(game.piece.shape).toEqual(shapeOf('T', 2));
}, { hint: 'In src/input.js, \'a\' asks for tryRotate(game, 2).' });

test('the other turn keys are as they were, and a does nothing while paused', () => {
  const game = makeGame(make('T', 0, 6, 3));
  input.handleKey(game, 'x');
  expect(game.piece.rotation).toBe(1);
  input.handleKey(game, 'z');
  input.handleKey(game, 'z');
  expect(game.piece.rotation).toBe(3);
  input.handleKey(game, 'A'); // not the same key as 'a'
  expect(game.piece.rotation).toBe(3);
  input.handleKey(game, 'p');
  input.handleKey(game, 'a');
  expect(game.piece.rotation).toBe(3);
}, { hint: 'Put the new key with the other turn keys, below the line that turns keys away when the game is not being played. Key names are exact: \'a\', not \'A\'.' });
