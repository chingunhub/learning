import { expect } from 'expect';
import {
  BACK_TO_BACK_FACTOR,
  COLS,
  COMBO_POINTS,
  LINE_POINTS,
  PERFECT_CLEAR_POINTS,
  ROWS,
  SPIN_POINTS,
} from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as gridFile from '../src/grid.js';
import { createRandom } from '../src/random.js';
import * as score from '../src/score.js';

const I_UP = [
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
];
const O = [
  [1, 1],
  [1, 1],
];
const T_DOWN = [
  [0, 0, 0],
  [1, 1, 1],
  [0, 1, 0],
];
const BLOCK = '#f2a65a';
const B = ROWS - 1;

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const count = (grid) => grid.flat().filter((cell) => cell !== null).length;

function makeGame() {
  const game = gameFile.createGame(createRandom(61));
  gameFile.startGame(game);
  game.grid = emptyGrid();
  game.clearDelay = 50;
  return game;
}
/** Land the piece in play and sit through the beat, if there is one. Returns the points it earned. */
function land(game) {
  const before = game.score;
  gameFile.landPiece(game);
  for (let t = 0; t < 100; t += 10) gameFile.update(game, 10);
  return game.score - before;
}
/** One stray block high up, so that a clear does not leave the well empty. */
function leftover(game) {
  game.grid[2][9] = BLOCK;
}
/** Set up `rows` (1 to 4) rows at the bottom, full but for column 0, with a long piece standing in the gap. */
function setUpClear(game, rows) {
  game.grid = emptyGrid();
  leftover(game);
  for (let i = 0; i < rows; i++) for (let col = 1; col < COLS; col++) game.grid[B - i][col] = BLOCK;
  // Below the rows being cleared, the long piece needs something to fill: block off the rest of column 0.
  game.piece = { type: 'I', shape: I_UP.map((r) => [...r]), color: '#f2a65a', rotation: 0, row: ROWS - 4, col: -2 };
  // Rows above the ones being cleared would get a block from the piece. That is fine: it is a leftover.
}
/** A landing that clears nothing. */
function landNothing(game) {
  game.piece = { type: 'O', shape: O.map((r) => [...r]), color: '#7bd389', rotation: 0, row: 6, col: 4 };
  return land(game);
}
/** A T wedged under an overhang, last moved by a turn, completing two rows. */
function setUpSpin(game, { rows = 2 } = {}) {
  game.grid = emptyGrid();
  leftover(game);
  for (let col = 0; col < COLS; col++) {
    if (col !== 4) game.grid[B][col] = BLOCK;
    if (col < 3 || col > 5) game.grid[B - 1][col] = BLOCK;
  }
  if (rows === 0) {
    game.grid[B][9] = null; // a hole in each row, away from the gap: the spin completes nothing
    game.grid[B - 1][9] = null;
  }
  game.grid[B - 2][5] = BLOCK; // the overhang
  game.piece = { type: 'T', shape: T_DOWN.map((r) => [...r]), color: '#5aa9e6', rotation: 2, row: B - 2, col: 3 };
  game.lastTurn = true;
}

// ---------- isDifficult ----------

test('four rows is a difficult clear, with or without a spin', () => {
  expect(score.isDifficult(4, false)).toBe(true);
  expect(score.isDifficult(4, true)).toBe(true);
}, { hint: 'Add isDifficult(cleared, spin) to src/score.js and export it. Four rows is difficult whatever spin says.' });

test('a spin that clears rows is a difficult clear', () => {
  expect([1, 2, 3].map((n) => score.isDifficult(n, true))).toEqual([true, true, true]);
}, { hint: 'The second way to be difficult: spin is true and cleared is above 0.' });

test('one to three rows without a spin is an easy clear', () => {
  expect([1, 2, 3].map((n) => score.isDifficult(n, false))).toEqual([false, false, false]);
}, { hint: 'Without a spin, only four rows counts.' });

test('clearing nothing is never a difficult clear', () => {
  expect(score.isDifficult(0, false)).toBe(false);
  expect(score.isDifficult(0, true)).toBe(false);
}, { hint: 'A spin that clears no rows is not a clear. The spin half of the rule needs cleared > 0 as well: return the value false, not 0.' });

// ---------- isEmptyGrid ----------

test('isEmptyGrid is true for an empty well', () => {
  expect(gridFile.isEmptyGrid(emptyGrid())).toBe(true);
}, { hint: 'Add isEmptyGrid(grid) to src/grid.js and export it: grid.every((row) => row.every((cell) => cell === null)).' });

test('isEmptyGrid is false if even one cell is filled, anywhere', () => {
  for (const [row, col] of [[0, 0], [B, COLS - 1], [7, 3], [B, 0]]) {
    const grid = emptyGrid();
    grid[row][col] = BLOCK;
    expect(gridFile.isEmptyGrid(grid)).toBe(false);
  }
}, { hint: 'Every row has to be checked, and every cell of each row. Looking only at the bottom row misses a block higher up.' });

test('isEmptyGrid changes nothing', () => {
  const grid = emptyGrid();
  grid[B][2] = BLOCK;
  gridFile.isEmptyGrid(grid);
  expect(count(grid)).toBe(1);
  expect(grid.length).toBe(ROWS);
}, { hint: 'It only looks.' });

// ---------- createGame ----------

test('a new game has no back-to-back chain', () => {
  expect(gameFile.createGame(createRandom(1)).backToBack).toBe(false);
}, { hint: 'Add backToBack: false to the object createGame returns.' });

// ---------- back-to-back ----------

test('the first four-row clear is scored normally, and starts a chain', () => {
  const game = makeGame();
  setUpClear(game, 4);
  expect(land(game)).toBe(LINE_POINTS[4]);
  expect(game.backToBack).toBe(true);
}, { hint: 'Use game.backToBack to decide the bonus first, and only then set it. Going in to the first difficult clear it is false, so there is no bonus yet.' });

test('a second four-row clear in a row is worth half as much again', () => {
  const game = makeGame();
  setUpClear(game, 4);
  land(game);
  setUpClear(game, 4);
  expect(land(game)).toBe(Math.round((LINE_POINTS[4] + COMBO_POINTS) * BACK_TO_BACK_FACTOR));
  expect(game.backToBack).toBe(true);
}, { hint: 'When the clear is difficult and game.backToBack is true: points = Math.round(points * BACK_TO_BACK_FACTOR). The points are the whole clear, combo bonus included.' });

test('landings that clear nothing do not break the chain', () => {
  const game = makeGame();
  setUpClear(game, 4);
  land(game);
  game.grid = emptyGrid();
  landNothing(game);
  landNothing(game);
  expect(game.backToBack).toBe(true);
  setUpClear(game, 4);
  expect(land(game)).toBe(Math.round(LINE_POINTS[4] * BACK_TO_BACK_FACTOR)); // the combo was reset, the chain was not
}, { hint: 'Only set game.backToBack on a landing that cleared rows. A landing that clears nothing leaves it as it was.' });

test('an easy clear breaks the chain', () => {
  const game = makeGame();
  setUpClear(game, 4);
  land(game);
  setUpClear(game, 2);
  expect(land(game)).toBe(LINE_POINTS[2] + COMBO_POINTS); // no bonus for an easy clear
  expect(game.backToBack).toBe(false);
  game.grid = emptyGrid();
  landNothing(game);
  setUpClear(game, 4);
  expect(land(game)).toBe(LINE_POINTS[4]); // a fresh chain: no bonus
  expect(game.backToBack).toBe(true);
}, { hint: 'After any clear, game.backToBack becomes isDifficult(cleared, spin). An easy clear makes it false.' });

test('a spin that clears rows chains with a four-row clear', () => {
  const game = makeGame();
  setUpClear(game, 4);
  land(game);
  game.grid = emptyGrid();
  landNothing(game);
  setUpSpin(game);
  expect(land(game)).toBe(Math.round((LINE_POINTS[2] + SPIN_POINTS[2]) * BACK_TO_BACK_FACTOR));
  expect(game.backToBack).toBe(true);
  expect(game.spins).toBe(1);
}, { hint: 'The bonus multiplies everything the clear earned: line points, combo and the spin bonus. Add them into one variable before multiplying.' });

test('a spin that clears nothing neither starts nor breaks a chain', () => {
  const fresh = makeGame();
  setUpSpin(fresh, { rows: 0 });
  expect(land(fresh)).toBe(SPIN_POINTS[0]);
  expect(fresh.backToBack).toBe(false);
  const chained = makeGame();
  setUpClear(chained, 4);
  land(chained);
  setUpSpin(chained, { rows: 0 });
  expect(land(chained)).toBe(SPIN_POINTS[0]); // no back-to-back bonus either
  expect(chained.backToBack).toBe(true);
}, { hint: 'The back-to-back step is only reached when rows were cleared. A spin with no rows still earns SPIN_POINTS[0], and nothing more.' });

test('back-to-back points are a whole number, multiplied by the level', () => {
  const game = makeGame();
  setUpClear(game, 4);
  land(game);
  game.level = 3;
  game.lines = 20;
  game.combo = 0;
  setUpSpin(game, { rows: 2 });
  const earned = land(game);
  expect(Number.isInteger(earned)).toBe(true);
  expect(earned).toBe(Math.round((LINE_POINTS[2] + SPIN_POINTS[2]) * BACK_TO_BACK_FACTOR) * 3);
}, { hint: 'Round after multiplying by the factor, then multiply by game.level, once, when adding to the score.' });

// ---------- the perfect clear ----------

test('a clear that empties the well earns the perfect clear bonus', () => {
  const game = makeGame();
  for (let col = 2; col < COLS; col++) {
    game.grid[B][col] = BLOCK;
    game.grid[B - 1][col] = BLOCK;
  }
  game.piece = { type: 'O', shape: O.map((r) => [...r]), color: '#7bd389', rotation: 0, row: ROWS - 2, col: 0 };
  expect(land(game)).toBe(LINE_POINTS[2] + PERFECT_CLEAR_POINTS);
  expect(count(game.grid)).toBe(0);
}, { hint: 'After the rows are removed, if isEmptyGrid(game.grid): points += PERFECT_CLEAR_POINTS.' });

test('a clear that leaves anything behind earns no perfect clear bonus', () => {
  const game = makeGame();
  setUpClear(game, 2);
  expect(land(game)).toBe(LINE_POINTS[2]);
}, { hint: 'One block left anywhere means the well is not empty.' });

test('an empty well without a clear earns nothing', () => {
  const game = makeGame(); // an empty well, and a piece that completes nothing
  expect(landNothing(game)).toBe(0);
}, { hint: 'The perfect clear bonus is only looked at when rows were cleared. And by then the piece is in the grid, so the well is not empty anyway.' });

test('the perfect clear bonus is added after back-to-back, not multiplied by it', () => {
  const game = makeGame();
  game.backToBack = true;
  for (let i = 0; i < 4; i++) for (let col = 1; col < COLS; col++) game.grid[B - i][col] = BLOCK;
  game.piece = { type: 'I', shape: I_UP.map((r) => [...r]), color: '#f2a65a', rotation: 0, row: ROWS - 4, col: -2 };
  expect(land(game)).toBe(Math.round(LINE_POINTS[4] * BACK_TO_BACK_FACTOR) + PERFECT_CLEAR_POINTS);
}, { hint: 'Apply the back-to-back factor first, then add PERFECT_CLEAR_POINTS. The other way round, the bonus gets multiplied too.' });

test('the perfect clear bonus is multiplied by the level', () => {
  const game = makeGame();
  game.level = 2;
  game.lines = 10;
  for (let col = 2; col < COLS; col++) game.grid[B][col] = BLOCK;
  game.grid[B - 1][5] = null;
  game.piece = { type: 'O', shape: [[1, 1]], color: '#7bd389', rotation: 0, row: B, col: 0 };
  expect(land(game)).toBe((LINE_POINTS[1] + PERFECT_CLEAR_POINTS) * 2);
}, { hint: 'All of a landing\'s points go into one variable, and that is multiplied by game.level when it is added to the score.' });

// ---------- the rest still works ----------

test('ordinary scoring is unchanged', () => {
  const game = makeGame();
  setUpClear(game, 1);
  expect(land(game)).toBe(LINE_POINTS[1]);
  setUpClear(game, 3);
  expect(land(game)).toBe(LINE_POINTS[3] + COMBO_POINTS);
  expect({ combo: game.combo, lines: game.lines, backToBack: game.backToBack }).toEqual({ combo: 2, lines: 4, backToBack: false });
  game.grid = emptyGrid();
  landNothing(game);
  expect(game.combo).toBe(0);
}, { hint: 'Easy clears, the combo and the line count work exactly as before. Only the way the points are gathered has changed.' });

test('a spin on its own is scored as before', () => {
  const game = makeGame();
  setUpSpin(game);
  expect(land(game)).toBe(LINE_POINTS[2] + SPIN_POINTS[2]);
  expect(game.backToBack).toBe(true);
}, { hint: 'The first difficult clear of a chain gets no bonus: just the line points and the spin bonus.' });
