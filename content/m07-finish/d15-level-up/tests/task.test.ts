import { expect } from 'expect';
import {
  COLS,
  COMBO_POINTS,
  DROP_INTERVAL,
  HARD_DROP_POINTS,
  LINE_POINTS,
  LINES_PER_LEVEL,
  MIN_DROP_INTERVAL,
  ROWS,
  SPEED_FACTOR,
  SPIN_POINTS,
} from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as levels from '../src/levels.js';
import { createRandom } from '../src/random.js';

const O = [
  [1, 1],
  [1, 1],
];
const T_DOWN = [
  [0, 0, 0],
  [1, 1, 1],
  [0, 1, 0],
];
const GREEN = '#7bd389';
const BLOCK = '#f2a65a';
const B = ROWS - 1;

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (shape, row, col) => ({ type: 'O', shape: shape.map((r) => [...r]), color: GREEN, rotation: 0, row, col });

function makeGame() {
  const game = gameFile.createGame(createRandom(13));
  game.grid = emptyGrid();
  return game;
}
/** Fill the bottom `rows` rows except for columns 0 and 1, then land an O there: it clears them. */
function clearWithO(game, rows) {
  for (let i = 0; i < rows; i++) for (let col = 2; col < COLS; col++) game.grid[B - i][col] = BLOCK;
  game.piece = piece(O, ROWS - 2, 0);
  gameFile.landPiece(game);
  game.grid = emptyGrid(); // tidy up whatever was left of the O
}
/** Land an O that completes nothing. */
function landNothing(game) {
  game.piece = piece(O, 4, 6);
  gameFile.landPiece(game);
  game.grid = emptyGrid();
}

// ---------- levelFor ----------

test('levelFor starts at 1 and stays there for the first lines', () => {
  expect([0, 1, 5, LINES_PER_LEVEL - 1].map((n) => levels.levelFor(n))).toEqual([1, 1, 1, 1]);
}, { hint: 'Divide the lines by LINES_PER_LEVEL, round down with Math.floor, and add 1 so that no lines is level 1.' });

test('levelFor goes up one level every LINES_PER_LEVEL lines', () => {
  const L = LINES_PER_LEVEL;
  expect([L, L + 1, 2 * L - 1, 2 * L, 2 * L + 3, 9 * L, 12 * L + 7].map((n) => levels.levelFor(n))).toEqual([2, 2, 2, 3, 3, 10, 13]);
}, { hint: 'The level changes exactly when the lines reach a multiple of LINES_PER_LEVEL: Math.floor(lines / LINES_PER_LEVEL) + 1. Rounding to the nearest would change it half-way.' });

test('levelFor always gives a whole number', () => {
  for (let n = 0; n < 60; n++) expect(Number.isInteger(levels.levelFor(n))).toBe(true);
}, { hint: 'Math.floor makes the division a whole number before 1 is added.' });

// ---------- dropIntervalFor ----------

test('level 1 drops at DROP_INTERVAL', () => {
  expect(levels.dropIntervalFor(1)).toBe(DROP_INTERVAL);
}, { hint: 'The factor is used level - 1 times, so at level 1 it is not used at all: SPEED_FACTOR ** 0 is 1.' });

test('each level multiplies the interval by SPEED_FACTOR', () => {
  const expected = [1, 2, 3, 4, 5, 6, 7, 8].map((level) => Math.round(DROP_INTERVAL * SPEED_FACTOR ** (level - 1)));
  expect([1, 2, 3, 4, 5, 6, 7, 8].map((level) => levels.dropIntervalFor(level))).toEqual(expected);
  expect(levels.dropIntervalFor(3)).toBe(320);
}, { hint: 'DROP_INTERVAL * SPEED_FACTOR ** (level - 1). The ** operator is "to the power of". Taking a fixed amount off each level gives different numbers.' });

test('the interval is a whole number of milliseconds', () => {
  expect(levels.dropIntervalFor(5)).toBe(205); // 204.8 rounded
  for (let level = 1; level < 30; level++) expect(Number.isInteger(levels.dropIntervalFor(level))).toBe(true);
}, { hint: 'Round the result with Math.round. Math.floor would give 204 for level 5.' });

test('the interval never goes below MIN_DROP_INTERVAL', () => {
  expect(levels.dropIntervalFor(13)).toBe(MIN_DROP_INTERVAL);
  expect(levels.dropIntervalFor(40)).toBe(MIN_DROP_INTERVAL);
  expect(levels.dropIntervalFor(500)).toBe(MIN_DROP_INTERVAL);
}, { hint: 'Math.max(MIN_DROP_INTERVAL, …) gives the larger of the two, so the floor wins once the curve drops under it.' });

test('the game only ever gets faster', () => {
  for (let level = 1; level < 30; level++) {
    expect(levels.dropIntervalFor(level + 1)).toBeLessThanOrEqual(levels.dropIntervalFor(level));
  }
  expect(levels.dropIntervalFor(11)).toBeGreaterThan(MIN_DROP_INTERVAL);
}, { hint: 'Each level multiplies by a number below 1, so the interval shrinks until it reaches the floor.' });

// ---------- createGame ----------

test('a new game is on level 1, at level 1\'s speed', () => {
  const game = gameFile.createGame(createRandom(1));
  expect({ level: game.level, dropInterval: game.dropInterval }).toEqual({ level: 1, dropInterval: DROP_INTERVAL });
}, { hint: 'Add level: 1 to the object createGame returns.' });

// ---------- landPiece: the level ----------

test('the level stays at 1 below the first threshold', () => {
  const game = makeGame();
  clearWithO(game, 2);
  clearWithO(game, 2);
  expect({ lines: game.lines, level: game.level, dropInterval: game.dropInterval }).toEqual({ lines: 4, level: 1, dropInterval: DROP_INTERVAL });
}, { hint: 'After each landing, game.level = levelFor(game.lines). Four lines is still level 1.' });

test('reaching the threshold raises the level and the speed', () => {
  const game = makeGame();
  game.lines = LINES_PER_LEVEL - 2;
  clearWithO(game, 2);
  expect(game.lines).toBe(LINES_PER_LEVEL);
  expect(game.level).toBe(2);
  expect(game.dropInterval).toBe(levels.dropIntervalFor(2));
}, { hint: 'In landPiece, after the lines are counted and scored: game.level = levelFor(game.lines), then game.dropInterval = dropIntervalFor(game.level).' });

test('a clear can jump past a threshold', () => {
  const game = makeGame();
  game.lines = 2 * LINES_PER_LEVEL - 1;
  clearWithO(game, 2);
  expect({ lines: game.lines, level: game.level }).toEqual({ lines: 2 * LINES_PER_LEVEL + 1, level: 3 });
  expect(game.dropInterval).toBe(320);
}, { hint: 'Work the level out from the line total every time. Adding one to the level when the lines "hit" a multiple of ten misses a clear that jumps over it.' });

test('the level follows the lines even on a landing that clears nothing', () => {
  const game = makeGame();
  game.lines = 4 * LINES_PER_LEVEL + 3;
  landNothing(game);
  expect(game.level).toBe(5);
  expect(game.dropInterval).toBe(205);
}, { hint: 'Refresh the level and the drop interval after every landing, not only inside the "cleared something" branch.' });

// ---------- landPiece: the score ----------

test('a clear is worth its points times the level', () => {
  const game = makeGame();
  game.level = 4;
  game.lines = 3 * LINES_PER_LEVEL;
  clearWithO(game, 2);
  expect(game.score).toBe(LINE_POINTS[2] * 4);
}, { hint: 'Multiply what clearScore returns by game.level before adding it to the score.' });

test('the combo bonus is multiplied too', () => {
  const game = makeGame();
  game.level = 3;
  game.lines = 2 * LINES_PER_LEVEL;
  game.combo = 2;
  clearWithO(game, 1);
  expect(game.score).toBe((LINE_POINTS[1] + COMBO_POINTS * 2) * 3);
}, { hint: 'The whole of clearScore(cleared, game.combo) is multiplied by the level: (line points + combo bonus) × level.' });

test('the clear that raises the level is scored at the old level', () => {
  const game = makeGame();
  game.lines = LINES_PER_LEVEL - 2; // level 1, two lines short of level 2
  clearWithO(game, 2);
  expect(game.level).toBe(2);
  expect(game.score).toBe(LINE_POINTS[2]); // × 1, not × 2
  clearWithO(game, 2); // the next one is played at level 2, with a combo of 1
  expect(game.score).toBe(LINE_POINTS[2] + (LINE_POINTS[2] + COMBO_POINTS) * 2);
}, { hint: 'Add the points first, then refresh game.level. The piece was played at the old level, under the old gravity.' });

test('a spin bonus is multiplied by the level', () => {
  const game = makeGame();
  // A T-shaped gap under an overhang, with two rows that the T completes.
  for (let col = 0; col < COLS; col++) {
    if (col !== 4) game.grid[B][col] = BLOCK;
    if (col < 3 || col > 5) game.grid[B - 1][col] = BLOCK;
  }
  game.grid[B - 2][5] = BLOCK;
  game.piece = { ...piece(T_DOWN, B - 2, 3), type: 'T' };
  game.lastTurn = true;
  game.level = 3;
  game.lines = 2 * LINES_PER_LEVEL;
  gameFile.landPiece(game);
  expect(game.spins).toBe(1);
  expect(game.score).toBe((LINE_POINTS[2] + SPIN_POINTS[2]) * 3);
}, { hint: 'The line that adds SPIN_POINTS[cleared] to the score gets the same × game.level as the line points.' });

test('hard-drop points are not multiplied', () => {
  const game = makeGame();
  game.level = 6;
  game.lines = 5 * LINES_PER_LEVEL;
  game.piece = piece(O, 2, 4);
  gameFile.hardDrop(game);
  expect(game.score).toBe(HARD_DROP_POINTS * (ROWS - 4));
}, { hint: 'hardDrop stays as it was. Only the points added in landPiece are multiplied by the level.' });

// ---------- through the game ----------

test('gravity really does speed up', () => {
  const fallIn = (ms, lines) => {
    const game = makeGame();
    game.lines = lines;
    landNothing(game); // the level and the interval are refreshed here
    game.piece = piece(O, 0, 4);
    for (let t = 0; t < ms; t += 10) gameFile.update(game, 10);
    return game.piece.row;
  };
  expect(fallIn(1000, 0)).toBe(2); // level 1: 500 ms a row
  expect(fallIn(1000, 2 * LINES_PER_LEVEL)).toBe(3); // level 3: 320 ms a row
  expect(fallIn(1000, 5 * LINES_PER_LEVEL)).toBe(6); // level 6: 164 ms a row
}, { hint: 'update already reads game.dropInterval. Once landPiece sets it from the level, the next piece falls faster.' });
