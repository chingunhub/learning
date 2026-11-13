import { expect } from 'expect';
import { COLS, COMBO_POINTS, HARD_DROP_POINTS, LINE_POINTS, LOCK_DELAY, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import { createRandom } from '../src/random.js';
import * as score from '../src/score.js';

const O = [
  [1, 1],
  [1, 1],
];
const GREEN = '#7bd389';
const BLOCK = '#f2a65a';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (row, col) => ({ type: 'O', shape: O.map((r) => [...r]), color: GREEN, rotation: 0, row, col });

function makeGame() {
  const game = gameFile.createGame(createRandom(9));
  game.grid = emptyGrid();
  return game;
}
/** Fill the bottom `rows` rows except for columns 0 and 1, where an O fits. */
function almostFull(game, rows) {
  for (let i = 0; i < rows; i++) {
    for (let col = 2; col < COLS; col++) game.grid[ROWS - 1 - i][col] = BLOCK;
  }
}
/** Land an O in the bottom-left corner. */
function landCorner(game) {
  game.piece = piece(ROWS - 2, 0);
  gameFile.landPiece(game);
}
/** Land an O high up on the right, where it completes nothing. Then tidy it away. */
function landNothing(game) {
  game.piece = piece(4, 6);
  gameFile.landPiece(game);
  game.grid[4][6] = game.grid[4][7] = game.grid[5][6] = game.grid[5][7] = null;
}

// ---------- clearScore ----------

test('clearScore pays the table value for 1 to 4 rows', () => {
  expect([1, 2, 3, 4].map((n) => score.clearScore(n, 0))).toEqual([LINE_POINTS[1], LINE_POINTS[2], LINE_POINTS[3], LINE_POINTS[4]]);
}, { hint: 'Use the number of rows as the index: LINE_POINTS[cleared]. LINE_POINTS comes from src/config.js.' });

test('clearScore adds the combo bonus', () => {
  expect(score.clearScore(1, 1)).toBe(LINE_POINTS[1] + COMBO_POINTS);
  expect(score.clearScore(2, 3)).toBe(LINE_POINTS[2] + COMBO_POINTS * 3);
  expect(score.clearScore(4, 10)).toBe(LINE_POINTS[4] + COMBO_POINTS * 10);
}, { hint: 'The bonus is COMBO_POINTS times combo, added to the line points.' });

test('clearScore pays nothing when no rows were cleared', () => {
  expect(score.clearScore(0, 0)).toBe(0);
  expect(score.clearScore(0, 5)).toBe(0);
}, { hint: 'With cleared at 0 there is no clear to reward, so no combo bonus either. Deal with that case first and return 0.' });

test('clearScore reads its numbers from config', () => {
  // More at once is worth more than the same rows one by one.
  expect(score.clearScore(4, 0)).toBeGreaterThan(score.clearScore(1, 0) * 4);
  expect(score.clearScore(1, 2) - score.clearScore(1, 1)).toBe(COMBO_POINTS);
}, { hint: 'Do not write 100 or 50 into the function. Import LINE_POINTS and COMBO_POINTS and use them.' });

// ---------- createGame ----------

test('a new game starts with no score and no combo', () => {
  const game = gameFile.createGame(createRandom(1));
  expect({ score: game.score, combo: game.combo }).toEqual({ score: 0, combo: 0 });
}, { hint: 'Add two fields to the object createGame returns: score: 0 and combo: 0.' });

// ---------- landPiece ----------

test('clearing rows adds their points to the score', () => {
  const game = makeGame();
  almostFull(game, 2);
  landCorner(game);
  expect(game.lines).toBe(2);
  expect(game.score).toBe(LINE_POINTS[2]);
}, { hint: 'In landPiece, keep what clearRows returns in a variable. If it is above 0, add clearScore(cleared, game.combo) to game.score.' });

test('a landing that clears nothing scores nothing', () => {
  const game = makeGame();
  landNothing(game);
  expect(game.score).toBe(0);
  expect(game.combo).toBe(0);
}, { hint: 'Only a landing that cleared at least one row adds to the score.' });

test('the score adds up over several clears', () => {
  const game = makeGame();
  almostFull(game, 2);
  landCorner(game); // 2 rows, combo 0
  landNothing(game);
  almostFull(game, 1);
  landCorner(game); // completes the bottom row only: 1 row, and the combo is 0 again
  expect(game.lines).toBe(3);
  expect(game.score).toBe(LINE_POINTS[2] + LINE_POINTS[1]);
}, { hint: 'Add to game.score with +=. Each clear is added on top of what was there.' });

test('a streak of clears builds the combo', () => {
  const game = makeGame();
  const combos = [];
  for (let i = 0; i < 3; i++) {
    almostFull(game, 2);
    landCorner(game);
    combos.push(game.combo);
  }
  expect(combos).toEqual([1, 2, 3]);
}, { hint: 'After a landing that cleared something, add one to game.combo.' });

test('each clear in a streak earns a bigger bonus, starting from none', () => {
  const game = makeGame();
  const earned = [];
  for (let i = 0; i < 3; i++) {
    const before = game.score;
    almostFull(game, 2);
    landCorner(game);
    earned.push(game.score - before);
  }
  expect(earned).toEqual([LINE_POINTS[2], LINE_POINTS[2] + COMBO_POINTS, LINE_POINTS[2] + COMBO_POINTS * 2]);
}, { hint: 'Use game.combo to work out the points first, and add one to it afterwards. The first clear of a streak is scored with a combo of 0.' });

test('a landing that clears nothing breaks the streak', () => {
  const game = makeGame();
  almostFull(game, 1);
  game.grid[ROWS - 2][5] = BLOCK;
  landCorner(game); // clears the bottom row only
  expect(game.combo).toBe(1);
  game.grid = emptyGrid();
  landNothing(game);
  expect(game.combo).toBe(0);
  const before = game.score;
  almostFull(game, 2);
  landCorner(game);
  expect(game.score - before).toBe(LINE_POINTS[2]); // no bonus: a new streak
  expect(game.combo).toBe(1);
}, { hint: 'When the landing cleared nothing, set game.combo = 0.' });

test('landing still does everything it did before', () => {
  const game = makeGame();
  const next = game.queue[0];
  almostFull(game, 2);
  landCorner(game);
  expect(game.piece.type).toBe(next);
  expect(game.grid.flat().every((cell) => cell === null)).toBe(true);
  expect({ canHold: game.canHold, lockTimer: game.lockTimer, over: game.over }).toEqual({ canHold: true, lockTimer: 0, over: false });
}, { hint: 'Scoring is added to landPiece. Locking, clearing, counting lines and bringing on the next piece stay as they were.' });

// ---------- hardDrop ----------

test('a hard drop pays for each row it fell', () => {
  const game = makeGame();
  game.piece = piece(2, 4);
  gameFile.hardDrop(game);
  expect(game.score).toBe(HARD_DROP_POINTS * (ROWS - 4));
}, { hint: 'In hardDrop, keep the drop distance in a variable, and add HARD_DROP_POINTS * distance to game.score. Work the distance out before the piece moves: afterwards it is 0.' });

test('a hard drop of no rows pays nothing', () => {
  const game = makeGame();
  game.piece = piece(ROWS - 2, 4);
  gameFile.hardDrop(game);
  expect(game.score).toBe(0);
}, { hint: 'Zero rows times any number of points is zero. No special case is needed if the distance is right.' });

test('a hard drop that clears rows earns both', () => {
  const game = makeGame();
  almostFull(game, 2);
  game.piece = piece(5, 0);
  gameFile.hardDrop(game);
  expect(game.score).toBe(HARD_DROP_POINTS * (ROWS - 7) + LINE_POINTS[2]);
  expect(game.combo).toBe(1);
}, { hint: 'hardDrop adds the drop points, and landPiece adds the line points. Nothing extra is needed to combine them.' });

test('only a hard drop pays for falling', () => {
  const game = makeGame();
  game.piece = piece(2, 4);
  input.handleKey(game, 'ArrowDown');
  for (let t = 0; t < 1000; t += 10) gameFile.update(game, 10); // soft drop to the floor
  input.releaseKey(game, 'ArrowDown');
  for (let t = 0; t < LOCK_DELAY + 20; t += 10) gameFile.update(game, 10); // and it locks
  expect(game.grid[ROWS - 1][4]).toBe(GREEN);
  expect(game.score).toBe(0);
}, { hint: 'The drop points belong in hardDrop only. tryMove and update should not touch the score.' });

test('the space bar scores through hardDrop', () => {
  const game = makeGame();
  game.piece = piece(2, 4);
  input.handleKey(game, ' ');
  expect(game.score).toBe(HARD_DROP_POINTS * (ROWS - 4));
}, { hint: 'Nothing changes in src/input.js: the space bar already calls hardDrop.' });
