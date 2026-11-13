import { expect } from 'expect';
import { COLS, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import * as kicks from '../src/kicks.js';
import { createRandom } from '../src/random.js';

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
const I_FLAT_LOW = [
  [0, 0, 0, 0],
  [0, 0, 0, 0],
  [1, 1, 1, 1],
  [0, 0, 0, 0],
];
const I_UP = [
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
];
const S_UP = [
  [0, 1, 1],
  [1, 1, 0],
  [0, 0, 0],
];
const BLUE = '#5aa9e6';
const BLOCK = '#f2a65a';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (shape, row, col) => ({ type: 'T', shape: shape.map((r) => [...r]), color: BLUE, row, col });
/** -0 and 0 are the same number to a player. Make them the same to the test. */
const plain = (list) => list.map(([dRow, dCol]) => [dRow + 0, dCol + 0]);

function makeGame(p, grid = emptyGrid()) {
  const game = gameFile.createGame(createRandom(41));
  gameFile.startGame(game);
  game.grid = grid;
  game.piece = p;
  return game;
}

// ---------- mirrorKicks ----------

test('mirrorKicks flips the sideways part of every kick', () => {
  const out = kicks.mirrorKicks([[0, 0], [0, -1], [0, 1], [-1, 0], [0, -2], [0, 2], [-2, 0]]);
  expect(plain(out)).toEqual([[0, 0], [0, 1], [0, -1], [-1, 0], [0, 2], [0, -2], [-2, 0]]);
}, { hint: 'Add mirrorKicks(kicks) to src/kicks.js and export it: kicks.map(([dRow, dCol]) => [dRow, -dCol]).' });

test('mirrorKicks keeps the rows and the order', () => {
  const out = kicks.mirrorKicks([[-1, 3], [2, -1], [0, 0]]);
  expect(plain(out)).toEqual([[-1, -3], [2, 1], [0, 0]]);
}, { hint: 'Only dCol changes sign. dRow is copied as it is, and the entries stay in the order they came in.' });

test('mirrorKicks returns a new list and leaves the old one alone', () => {
  const table = [[0, 0], [0, -1], [-1, 0]];
  const out = kicks.mirrorKicks(table);
  expect(table).toEqual([[0, 0], [0, -1], [-1, 0]]);
  expect(out).not.toBe(table);
  expect(out[1]).not.toBe(table[1]);
}, { hint: 'map builds a new array, and each entry should be a new pair too. Do not change the numbers inside the pairs you were given.' });

test('mirroring twice gives the table back, and an empty table stays empty', () => {
  const table = [[0, 0], [0, -1], [0, 1], [-1, 0]];
  expect(plain(kicks.mirrorKicks(kicks.mirrorKicks(table)))).toEqual(table);
  expect(kicks.mirrorKicks([])).toEqual([]);
}, { hint: 'Flipping a sign twice is no change. With nothing to map over, the result is an empty list.' });

test('KICKS itself is not changed by turning', () => {
  const before = JSON.stringify(kicks.KICKS);
  const game = makeGame(piece(T_UP, 5, 3));
  gameFile.tryRotate(game, -1);
  gameFile.tryRotate(game, -1);
  gameFile.tryRotate(game, 2);
  expect(JSON.stringify(kicks.KICKS)).toBe(before);
}, { hint: 'tryRotate uses mirrorKicks(KICKS) for a counter-clockwise turn. KICKS stays as you wrote it.' });

// ---------- mirrored turns ----------

test('a counter-clockwise turn is kicked the mirror-image way', () => {
  // A T in the middle with a block right under its centre, and one right above it:
  // neither turn fits in place or one row up, and both sides are free.
  const setUp = () => {
    const grid = emptyGrid();
    grid[7][4] = BLOCK;
    grid[4][4] = BLOCK;
    return makeGame(piece(T_UP, 5, 3), grid);
  };
  const right = setUp();
  expect(gameFile.tryRotate(right, 1)).toBe(true);
  const left = setUp();
  expect(gameFile.tryRotate(left, -1)).toBe(true);
  expect(right.piece.shape).toEqual(T_RIGHT);
  expect(left.piece.shape).toEqual(T_LEFT);
  const moved = { cw: right.piece.col - 3, ccw: left.piece.col - 3 };
  expect(moved.cw).not.toBe(0);
  expect(moved.ccw).toBe(-moved.cw);
  expect(left.piece.row).toBe(right.piece.row);
}, { hint: 'For direction -1, hand findKick the mirrored table: mirrorKicks(KICKS). Then whatever sideways kick a clockwise turn gets here, the counter-clockwise turn gets the opposite one.' });

test('wall kicks still work in both directions', () => {
  const atLeft = makeGame(piece(T_RIGHT, 5, -1)); // blocks in columns 0 and 1
  expect(gameFile.tryRotate(atLeft, -1)).toBe(true);
  expect(atLeft.piece.shape).toEqual(T_UP);
  expect(atLeft.piece.col).toBe(0);
  const atRight = makeGame(piece(T_LEFT, 5, COLS - 2)); // blocks in the last two columns
  expect(gameFile.tryRotate(atRight, -1)).toBe(true);
  expect(atRight.piece.shape).toEqual(T_DOWN);
  expect(atRight.piece.col).toBe(COLS - 3);
}, { hint: 'A mirrored table still has a kick to each side, so counter-clockwise turns come off both walls.' });

test('a clockwise turn is unchanged, and a turn with room does not move', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  expect(gameFile.tryRotate(game, 1)).toBe(true);
  expect(game.piece.shape).toEqual(T_RIGHT);
  expect(gameFile.tryRotate(game, -1)).toBe(true);
  expect(game.piece.shape).toEqual(T_UP);
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: 5, col: 3 });
}, { hint: 'Direction 1 still uses rotateRight and KICKS. [0, 0] mirrors to itself, so a piece with room stays put either way.' });

// ---------- the half turn ----------

test('direction 2 turns the piece half-way round', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  expect(gameFile.tryRotate(game, 2)).toBe(true);
  expect(game.piece.shape).toEqual(T_DOWN);
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: 5, col: 3 });
  const long = makeGame(piece(I_FLAT, 5, 3));
  gameFile.tryRotate(long, 2);
  expect(long.piece.shape).toEqual(I_FLAT_LOW);
}, { hint: 'For direction 2 the turned matrix is rotateRight(rotateRight(game.piece.shape)). The piece stays in the same box.' });

test('two half turns bring the piece back', () => {
  const game = makeGame(piece(S_UP, 5, 3));
  gameFile.tryRotate(game, 2);
  expect(game.piece.shape).not.toEqual(S_UP);
  gameFile.tryRotate(game, 2);
  expect(game.piece.shape).toEqual(S_UP);
}, { hint: 'Four quarter turns are a full circle, so two half turns are too.' });

test('a half turn does not need the quarter-turned position to be free', () => {
  // A long piece lying in a tunnel one row high: it can't stand up, but it can flip over.
  const grid = emptyGrid();
  for (let col = 0; col < COLS; col++) {
    grid[10][col] = BLOCK;
    grid[13][col] = BLOCK;
  }
  const game = makeGame(piece(I_FLAT, 10, 3), grid); // its blocks are in row 11
  expect(gameFile.tryRotate(game, 1)).toBe(false);
  expect(gameFile.tryRotate(game, 2)).toBe(true);
  expect(game.piece.shape).toEqual(I_FLAT_LOW);
  expect(game.piece.row).toBe(10); // now its blocks are in row 12
}, { hint: 'Turn the matrix twice, then try that result once. Calling tryRotate twice would stop at the quarter turn, which has no room here.' });

test('a half turn is kicked when it has to be', () => {
  const game = makeGame(piece(T_UP, ROWS - 2, 3)); // lying on the floor
  expect(gameFile.tryRotate(game, 2)).toBe(true);
  expect(game.piece.shape).toEqual(T_DOWN);
  expect(game.piece.row).toBe(ROWS - 3); // one row up, so its point is on the floor
}, { hint: 'A half turn goes through findKick with KICKS, like a clockwise turn.' });

test('a half turn with nowhere to go is refused', () => {
  // Solid from row 8 down, with one T-shaped pocket at the very bottom and a T pointing down in it.
  const grid = emptyGrid();
  for (let row = 8; row < ROWS; row++) grid[row].fill(BLOCK);
  for (const [row, col] of [[ROWS - 2, 3], [ROWS - 2, 4], [ROWS - 2, 5], [ROWS - 1, 4]]) grid[row][col] = null;
  const game = makeGame(piece(T_DOWN, ROWS - 3, 3), grid);
  expect(gameFile.tryRotate(game, 2)).toBe(false);
  expect(game.piece.shape).toEqual(T_DOWN);
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: ROWS - 3, col: 3 });
}, { hint: 'When findKick returns null, nothing changes and tryRotate returns false, whichever direction was asked for.' });

test('a half turn counts as a turn everywhere else', () => {
  const game = makeGame(piece(T_UP, ROWS - 2, 3));
  for (let t = 0; t < 200; t += 10) gameFile.update(game, 10); // resting: the lock timer is running
  gameFile.tryRotate(game, 2);
  expect({ lastTurn: game.lastTurn, lockTimer: game.lockTimer, lockResets: game.lockResets }).toEqual({ lastTurn: true, lockTimer: 0, lockResets: 1 });
  expect({ type: game.piece.type, color: game.piece.color }).toEqual({ type: 'T', color: BLUE });
}, { hint: 'Only the matrix and the table differ between the three directions. What happens after a turn has worked is the same code for all of them.' });

// ---------- the key ----------

test('the a key turns the piece half-way round', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  input.handleKey(game, 'a');
  expect(game.piece.shape).toEqual(T_DOWN);
}, { hint: 'In src/input.js, \'a\' asks for tryRotate(game, 2).' });

test('the other turn keys are as they were, and a does nothing while paused', () => {
  const game = makeGame(piece(T_UP, 5, 3));
  input.handleKey(game, 'x');
  expect(game.piece.shape).toEqual(T_RIGHT);
  input.handleKey(game, 'z');
  input.handleKey(game, 'z');
  expect(game.piece.shape).toEqual(T_LEFT);
  input.handleKey(game, 'p');
  input.handleKey(game, 'a');
  expect(game.piece.shape).toEqual(T_LEFT);
}, { hint: 'Put the new key with the other turn keys, below the line that turns keys away when the game is not being played.' });
