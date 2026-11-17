import { expect } from 'expect';
import { COLS, LOCK_DELAY, REPEAT_DELAY, REPEAT_INTERVAL, ROWS, SOFT_DROP_INTERVAL } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import { createRandom } from '../src/random.js';

const O = [
  [1, 1],
  [1, 1],
];
const T = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const GREEN = '#7bd389';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (shape, row, col) => ({ type: 'O', shape: shape.map((r) => [...r]), color: GREEN, rotation: 0, row, col });
const count = (grid) => grid.flat().filter((cell) => cell !== null).length;

/** A game with an O high in an empty well, and timings set to round numbers. */
function makeGame(col = 4, row = 2) {
  const game = gameFile.createGame(createRandom(7));
  game.grid = emptyGrid();
  game.piece = piece(O, row, col);
  game.dropInterval = 100000; // gravity out of the way, unless a test sets it
  game.repeatDelay = 170;
  game.repeatInterval = 50;
  return game;
}
/** Run the game for `ms` milliseconds, in 10 ms frames. */
function run(game, ms) {
  for (let t = 0; t < ms; t += 10) gameFile.update(game, 10);
}

// ---------- createGame ----------

test('a new game holds no keys, and has the repeat timings', () => {
  const game = gameFile.createGame(createRandom(1));
  expect({
    moveDir: game.moveDir,
    moveTimer: game.moveTimer,
    softDrop: game.softDrop,
    repeatDelay: game.repeatDelay,
    repeatInterval: game.repeatInterval,
  }).toEqual({ moveDir: 0, moveTimer: 0, softDrop: false, repeatDelay: REPEAT_DELAY, repeatInterval: REPEAT_INTERVAL });
}, { hint: 'Add five fields to the object createGame returns: moveDir: 0, moveTimer: 0, softDrop: false, repeatDelay: REPEAT_DELAY and repeatInterval: REPEAT_INTERVAL.' });

// ---------- handleKey ----------

test('pressing left or right moves once and records the direction', () => {
  const game = makeGame(4);
  input.handleKey(game, 'ArrowLeft');
  expect({ col: game.piece.col, moveDir: game.moveDir }).toEqual({ col: 3, moveDir: -1 });
  input.handleKey(game, 'ArrowRight');
  expect({ col: game.piece.col, moveDir: game.moveDir }).toEqual({ col: 4, moveDir: 1 });
}, { hint: 'In handleKey, ArrowLeft still calls tryMove(game, 0, -1), and now also sets game.moveDir = -1. ArrowRight sets it to 1.' });

test('pressing a direction starts its timer from 0', () => {
  const game = makeGame(4);
  game.moveTimer = 140;
  input.handleKey(game, 'ArrowRight');
  expect(game.moveTimer).toBe(0);
}, { hint: 'Set game.moveTimer = 0 on every left or right press. A leftover value would make the first repeat come too soon.' });

test('the direction is recorded even when the first move is refused', () => {
  const game = makeGame(0); // against the left wall
  input.handleKey(game, 'ArrowLeft');
  expect({ col: game.piece.col, moveDir: game.moveDir }).toEqual({ col: 0, moveDir: -1 });
}, { hint: 'Set moveDir and moveTimer whatever tryMove returned. The key is held either way.' });

test('pressing down moves one row and switches soft drop on', () => {
  const game = makeGame(4, 2);
  input.handleKey(game, 'ArrowDown');
  expect({ row: game.piece.row, softDrop: game.softDrop }).toEqual({ row: 3, softDrop: true });
}, { hint: 'ArrowDown still calls tryMove(game, 1, 0), and now also sets game.softDrop = true.' });

// ---------- releaseKey ----------

test('letting go of the held direction clears it', () => {
  const game = makeGame(4);
  input.handleKey(game, 'ArrowLeft');
  input.releaseKey(game, 'ArrowLeft');
  expect(game.moveDir).toBe(0);
  input.handleKey(game, 'ArrowRight');
  input.releaseKey(game, 'ArrowRight');
  expect(game.moveDir).toBe(0);
}, { hint: 'Add releaseKey(game, key) to src/input.js and export it. Releasing ArrowLeft while game.moveDir is -1 sets it to 0, and the same for ArrowRight and 1.' });

test('the last key pressed wins', () => {
  const game = makeGame(4);
  input.handleKey(game, 'ArrowLeft');
  input.handleKey(game, 'ArrowRight'); // both down now
  expect(game.moveDir).toBe(1);
  input.releaseKey(game, 'ArrowLeft'); // not the held direction
  expect(game.moveDir).toBe(1);
  input.releaseKey(game, 'ArrowRight');
  expect(game.moveDir).toBe(0);
}, { hint: 'Releasing a key only clears moveDir when it is that key\'s own direction that is stored. Check game.moveDir before setting it to 0.' });

test('letting go of down switches soft drop off', () => {
  const game = makeGame(4);
  input.handleKey(game, 'ArrowDown');
  input.releaseKey(game, 'ArrowDown');
  expect(game.softDrop).toBe(false);
}, { hint: 'Releasing ArrowDown sets game.softDrop = false.' });

test('letting go of other keys changes nothing', () => {
  const game = makeGame(4);
  input.handleKey(game, 'ArrowLeft');
  input.handleKey(game, 'ArrowDown');
  for (const key of ['x', 'z', ' ', 'c', 'Shift', 'ArrowUp', 'a']) input.releaseKey(game, key);
  expect({ moveDir: game.moveDir, softDrop: game.softDrop }).toEqual({ moveDir: -1, softDrop: true });
  expect(count(game.grid)).toBe(0);
}, { hint: 'releaseKey only cares about the three arrow keys that can be held. It never moves, turns or drops anything.' });

// ---------- the repeat ----------

test('a held direction waits for the delay before repeating', () => {
  const game = makeGame(4);
  input.handleKey(game, 'ArrowRight'); // col 5
  run(game, 160);
  expect(game.piece.col).toBe(5);
  run(game, 10);
  expect(game.piece.col).toBe(6);
}, { hint: 'In update, while game.moveDir is not 0, add dt to game.moveTimer. When it has reached game.repeatDelay, try to move one column: tryMove(game, 0, game.moveDir).' });

test('after the delay, it repeats once per interval', () => {
  const game = makeGame(1);
  input.handleKey(game, 'ArrowRight'); // col 2
  run(game, 170); // col 3
  run(game, 40);
  expect(game.piece.col).toBe(3);
  run(game, 10); // 220 ms
  expect(game.piece.col).toBe(4);
  run(game, 50); // 270 ms
  expect(game.piece.col).toBe(5);
  run(game, 100); // 370 ms
  expect(game.piece.col).toBe(7);
}, { hint: 'Inside the loop, take game.repeatInterval off the timer, not game.repeatDelay. Then the timer only has to climb one interval to fire again.' });

test('it repeats in the held direction', () => {
  const game = makeGame(6);
  input.handleKey(game, 'ArrowLeft'); // col 5
  run(game, 270);
  expect(game.piece.col).toBe(2);
}, { hint: 'The move is tryMove(game, 0, game.moveDir): -1 goes left and 1 goes right.' });

test('one long frame pays for every repeat it covers', () => {
  const game = makeGame(1);
  input.handleKey(game, 'ArrowRight'); // col 2
  gameFile.update(game, 300); // repeats at 170, 220 and 270 ms
  expect(game.piece.col).toBe(5);
}, { hint: 'Use while, not if, as in the drop loop: one frame can be worth several repeats.' });

test('update reads the timings from the game', () => {
  const game = makeGame(1);
  game.repeatDelay = 400;
  game.repeatInterval = 120;
  input.handleKey(game, 'ArrowRight'); // col 2
  run(game, 390);
  expect(game.piece.col).toBe(2);
  run(game, 10); // 400 ms
  expect(game.piece.col).toBe(3);
  run(game, 120); // 520 ms
  expect(game.piece.col).toBe(4);
}, { hint: 'Use game.repeatDelay and game.repeatInterval, not the constants. The preview\'s buttons change them.' });

test('nothing repeats after the key comes up', () => {
  const game = makeGame(1);
  input.handleKey(game, 'ArrowRight'); // col 2
  run(game, 100);
  input.releaseKey(game, 'ArrowRight');
  run(game, 500);
  expect(game.piece.col).toBe(2);
}, { hint: 'With game.moveDir at 0, update does not touch the move timer or the piece\'s column.' });

test('a quick tap moves exactly one column, every time', () => {
  const game = makeGame(1);
  for (let i = 0; i < 4; i++) {
    input.handleKey(game, 'ArrowRight');
    run(game, 100);
    input.releaseKey(game, 'ArrowRight');
    run(game, 30);
  }
  expect(game.piece.col).toBe(5);
}, { hint: 'Four taps of 100 ms each are four columns. If it moved further, time from one tap is being carried into the next: the timer starts from 0 on each press.' });

test('a held direction stops at the wall and nothing breaks', () => {
  const game = makeGame(6);
  input.handleKey(game, 'ArrowRight');
  run(game, 1000);
  expect(game.piece.col).toBe(COLS - 2);
}, { hint: 'Repeats go through tryMove, so the wall refuses them like any other move.' });

test('turning to the other direction starts the wait again', () => {
  const game = makeGame(4);
  input.handleKey(game, 'ArrowLeft'); // col 3
  run(game, 160);
  input.handleKey(game, 'ArrowRight'); // col 4, and a fresh timer
  run(game, 160);
  expect(game.piece.col).toBe(4);
  run(game, 10);
  expect(game.piece.col).toBe(5);
}, { hint: 'Each press of left or right sets game.moveTimer back to 0, so the new direction waits its own full delay.' });

// ---------- soft drop ----------

test('holding down makes gravity quicker', () => {
  const game = makeGame(4, 2);
  game.dropInterval = 500;
  input.handleKey(game, 'ArrowDown'); // row 3, soft drop on
  run(game, SOFT_DROP_INTERVAL * 6);
  expect(game.piece.row).toBe(9);
}, { hint: 'In update, while game.softDrop is true, a drop costs SOFT_DROP_INTERVAL in place of game.dropInterval. Work the price out once and use it in the loop\'s condition and in the subtraction.' });

test('pressing down starts the drop timer afresh, so the piece does not jump', () => {
  const game = makeGame(4, 2);
  game.dropInterval = 500;
  run(game, 480); // nearly a whole slow drop saved up
  expect(game.piece.row).toBe(2);
  input.handleKey(game, 'ArrowDown'); // row 3
  expect(game.dropTimer).toBe(0);
  run(game, 10);
  expect(game.piece.row).toBe(3); // the saved time was not spent at the soft drop price
  run(game, SOFT_DROP_INTERVAL - 10);
  expect(game.piece.row).toBe(4);
}, { hint: 'The timer may hold nearly a whole game.dropInterval when down is pressed. At the soft drop price that buys many rows at once. When soft drop starts, set game.dropTimer to 0.' });

test('a down key that repeats while held does not keep restarting the timer', () => {
  const game = makeGame(4, 2);
  game.dropInterval = 500;
  input.handleKey(game, 'ArrowDown'); // row 3
  run(game, SOFT_DROP_INTERVAL - 10);
  input.handleKey(game, 'ArrowDown'); // the keyboard repeating the held key: row 4
  expect(game.dropTimer).toBe(SOFT_DROP_INTERVAL - 10);
  run(game, 10);
  expect(game.piece.row).toBe(5);
}, { hint: 'A held key sends keydown again and again. Only set game.dropTimer to 0 when game.softDrop was not already true.' });

test('letting go of down puts gravity back', () => {
  const game = makeGame(4, 2);
  game.dropInterval = 500;
  input.handleKey(game, 'ArrowDown'); // row 3
  input.releaseKey(game, 'ArrowDown');
  run(game, 490);
  expect(game.piece.row).toBe(3);
  run(game, 10);
  expect(game.piece.row).toBe(4);
}, { hint: 'With game.softDrop false, a drop costs game.dropInterval, exactly as before this drill.' });

test('soft drop never slows a fast game down', () => {
  const game = makeGame(4, 2);
  game.dropInterval = 10; // already faster than a soft drop
  game.softDrop = true;
  run(game, 60);
  expect(game.piece.row).toBe(8);
}, { hint: 'Take the smaller of the two prices: Math.min(SOFT_DROP_INTERVAL, game.dropInterval).' });

test('holding down does not make a resting piece lock sooner', () => {
  const game = makeGame(4, ROWS - 2); // an O on the floor
  input.handleKey(game, 'ArrowDown');
  run(game, LOCK_DELAY - 10);
  expect(count(game.grid)).toBe(0);
  run(game, 10);
  expect(count(game.grid)).toBe(4);
}, { hint: 'Soft drop only changes what a gravity drop costs. The resting branch of update, with its lock timer, stays as it was.' });

// ---------- the rest still works ----------

test('the one-press keys still work, and hold nothing', () => {
  const game = makeGame(4, 2);
  game.piece = { ...piece(T, 2, 3), type: 'T' };
  input.handleKey(game, 'x');
  input.handleKey(game, 'z');
  input.handleKey(game, 'c');
  expect({ hold: game.hold, moveDir: game.moveDir, softDrop: game.softDrop }).toEqual({ hold: 'T', moveDir: 0, softDrop: false });
  input.handleKey(game, ' ');
  expect(count(game.grid)).toBe(4);
}, { hint: 'Turning, holding and the hard drop are untouched: one press, one action.' });

test('a held direction restarts the lock wait when it moves the piece', () => {
  const game = makeGame(4, ROWS - 2);
  run(game, 100);
  input.handleKey(game, 'ArrowRight'); // one reset
  run(game, 170); // the first repeat: another
  expect(game.lockResets).toBe(2);
  expect(count(game.grid)).toBe(0);
}, { hint: 'Repeats are ordinary tryMove calls, so they spend the lock budget like any move. Do the repeating before update decides whether the piece is resting.' });

test('nothing repeats once the game is over', () => {
  const game = makeGame(4);
  input.handleKey(game, 'ArrowRight');
  game.over = true;
  run(game, 500);
  expect(game.piece.col).toBe(5);
}, { hint: 'The game-over check stays first in update, before the repeat.' });
