import { expect } from 'expect';
import { COLS, LOCK_DELAY, ROWS, SOFT_DROP_INTERVAL } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import { createRandom } from '../src/random.js';

const O = [
  [1, 1],
  [1, 1],
];
const GREEN = '#7bd389';
const BLOCK = '#f2a65a';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (row, col) => ({ type: 'O', shape: O.map((r) => [...r]), color: GREEN, rotation: 0, row, col });
const count = (grid) => grid.flat().filter((cell) => cell !== null).length;

/** A started game with an O high in an empty well, and gravity out of the way. */
function makeGame(col = 4, row = 2) {
  const game = gameFile.createGame(createRandom(31));
  gameFile.startGame(game);
  game.grid = emptyGrid();
  game.piece = piece(row, col);
  game.dropInterval = 100000;
  game.repeatDelay = 100;
  game.repeatInterval = 50;
  return game;
}
function run(game, ms) {
  for (let t = 0; t < ms; t += 10) gameFile.update(game, 10);
}
/**
 * Give the game an instant repeat: an interval of 0. The interval is watched, so that code which
 * would loop for ever on it is stopped with a message, and the rest of the tests can still run.
 */
function instantRepeat(game) {
  let reads = 0;
  Object.defineProperty(game, 'repeatInterval', {
    configurable: true,
    get() {
      reads += 1;
      if (reads > 20000) throw new Error('update is stuck in a loop: taking an interval of 0 off the timer never lowers it.');
      return 0;
    },
    set() {},
  });
}

// ---------- createGame ----------

test('a new game has a soft drop interval', () => {
  const game = gameFile.createGame(createRandom(1));
  expect(game.softDropInterval).toBe(SOFT_DROP_INTERVAL);
}, { hint: 'Add softDropInterval: SOFT_DROP_INTERVAL to the object createGame returns.' });

// ---------- instant repeat ----------

test('with an interval of 0, a held direction reaches the wall the moment the delay is up', () => {
  const game = makeGame(4);
  instantRepeat(game);
  input.handleKey(game, 'ArrowRight'); // col 5
  run(game, 90);
  expect(game.piece.col).toBe(5);
  run(game, 10);
  expect(game.piece.col).toBe(COLS - 2);
}, { hint: 'In update, when game.repeatInterval is 0 and game.moveTimer has reached game.repeatDelay: while (tryMove(game, 0, game.moveDir)) {}. The loop ends when a move is refused.' });

test('it slides left as well as right', () => {
  const game = makeGame(6);
  instantRepeat(game);
  input.handleKey(game, 'ArrowLeft');
  run(game, 100);
  expect(game.piece.col).toBe(0);
}, { hint: 'Slide in the held direction: game.moveDir is -1 or 1.' });

test('an interval of 0 does not freeze the game', () => {
  const game = makeGame(4);
  instantRepeat(game);
  input.handleKey(game, 'ArrowRight');
  run(game, 3000); // held for three seconds against the wall
  expect(game.piece.col).toBe(COLS - 2);
}, { hint: 'The old loop takes game.repeatInterval off the timer each time round. With 0, the timer never drops and the loop never ends. Keep that loop for intervals above 0 only.' });

test('the timer does not grow without end while a key is held', () => {
  const game = makeGame(4);
  instantRepeat(game);
  input.handleKey(game, 'ArrowRight');
  run(game, 5000);
  expect(game.moveTimer).toBe(game.repeatDelay);
}, { hint: 'In the instant branch, once the delay has been reached, set game.moveTimer = game.repeatDelay.' });

test('an instant slide stops at a block', () => {
  const game = makeGame(1, 5);
  game.grid[5][6] = BLOCK;
  instantRepeat(game);
  input.handleKey(game, 'ArrowRight'); // col 2
  run(game, 100);
  expect(game.piece.col).toBe(4); // its right half is in column 5, against the block
}, { hint: 'The slide is made of ordinary tryMove calls, so anything that refuses a move ends it.' });

test('a tap still moves exactly one column', () => {
  const game = makeGame(4);
  instantRepeat(game);
  input.handleKey(game, 'ArrowRight');
  run(game, 60);
  input.releaseKey(game, 'ArrowRight');
  run(game, 500);
  expect(game.piece.col).toBe(5);
}, { hint: 'Nothing slides until game.moveTimer has reached game.repeatDelay, and nothing at all happens once the direction is let go.' });

test('a direction held through a landing sends the next piece to the wall at once', () => {
  const game = makeGame(4);
  instantRepeat(game);
  input.handleKey(game, 'ArrowLeft');
  run(game, 300); // well past the delay
  gameFile.hardDrop(game); // a new piece appears in the middle
  expect(game.piece.row).toBe(0);
  const width = game.piece.shape.length;
  gameFile.update(game, 10);
  // Against the left wall: one more step left is refused.
  expect(gameFile.tryMove(game, 0, -1)).toBe(false);
  expect(game.piece.col).toBeLessThan(Math.floor((COLS - width) / 2));
}, { hint: 'Nothing resets game.moveDir or game.moveTimer when a piece lands, so the first update of the new piece slides it. If this fails, check that landing and spawning leave those two fields alone.' });

test('an interval above 0 still repeats step by step', () => {
  const game = makeGame(1);
  input.handleKey(game, 'ArrowRight'); // col 2
  run(game, 100); // col 3
  run(game, 50); // col 4
  expect(game.piece.col).toBe(4);
  gameFile.update(game, 100); // one long frame: two more
  expect(game.piece.col).toBe(6);
}, { hint: 'The loop from step 13 stays, inside the branch for intervals above 0.' });

// ---------- soft drop ----------

test('soft drop reads its speed from the game', () => {
  const game = makeGame(4, 2);
  game.dropInterval = 500;
  game.softDropInterval = 20;
  input.handleKey(game, 'ArrowDown'); // row 3
  run(game, 100);
  expect(game.piece.row).toBe(8);
}, { hint: 'Use game.softDropInterval in update, not the constant SOFT_DROP_INTERVAL.' });

test('soft drop still never slows a fast game', () => {
  const game = makeGame(4, 2);
  game.dropInterval = 10;
  game.softDropInterval = 50;
  game.softDrop = true;
  run(game, 60);
  expect(game.piece.row).toBe(8);
}, { hint: 'Math.min(game.softDropInterval, game.dropInterval): the smaller of the two prices.' });

test('with a soft drop interval of 0, holding down puts the piece on the floor in one update', () => {
  const game = makeGame(4, 2);
  game.softDropInterval = 0;
  game.softDrop = true;
  gameFile.update(game, 10);
  expect(game.piece.row).toBe(ROWS - 2);
}, { hint: 'When game.softDrop is true and game.softDropInterval is 0, move the piece down by dropDistance(game.grid, game.piece) in one tryMove.' });

test('an instant soft drop lands on the stack, not through it', () => {
  const game = makeGame(4, 2);
  game.grid[12][4] = BLOCK;
  game.softDropInterval = 0;
  game.softDrop = true;
  gameFile.update(game, 10);
  expect(game.piece.row).toBe(10);
}, { hint: 'The distance comes from dropDistance, which already stops at the first block.' });

test('an instant soft drop does not lock the piece', () => {
  const game = makeGame(4, 2);
  game.softDropInterval = 0;
  input.handleKey(game, 'ArrowDown');
  gameFile.update(game, 10);
  expect(count(game.grid)).toBe(0);
  run(game, LOCK_DELAY - 20);
  expect(count(game.grid)).toBe(0);
  expect(gameFile.tryMove(game, 0, 1)).toBe(true); // it can still be moved
  run(game, LOCK_DELAY);
  expect(count(game.grid)).toBe(4);
}, { hint: 'Only move the piece. Do not call landPiece: from the next update the piece is resting, and the lock timer does the rest.' });

test('an instant soft drop is free, and leaves the drop timer at 0', () => {
  const game = makeGame(4, 2);
  game.softDropInterval = 0;
  game.dropTimer = 70;
  game.softDrop = true;
  gameFile.update(game, 10);
  expect(game.score).toBe(0);
  expect(game.dropTimer).toBe(0);
}, { hint: 'Set game.dropTimer = 0 in the instant branch. Points for falling are only paid by hardDrop.' });

test('without down held, a soft drop interval of 0 changes nothing', () => {
  const game = makeGame(4, 2);
  game.dropInterval = 500;
  game.softDropInterval = 0;
  run(game, 490);
  expect(game.piece.row).toBe(2);
  run(game, 10);
  expect(game.piece.row).toBe(3);
}, { hint: 'The instant branch needs both: game.softDrop is true, and game.softDropInterval is 0.' });

test('instant handling does nothing while the game is paused', () => {
  const game = makeGame(4, 2);
  instantRepeat(game);
  game.softDropInterval = 0;
  input.handleKey(game, 'ArrowRight');
  input.handleKey(game, 'ArrowDown');
  const at = { row: game.piece.row, col: game.piece.col };
  gameFile.togglePause(game);
  run(game, 1000);
  expect({ row: game.piece.row, col: game.piece.col }).toEqual(at);
}, { hint: 'The state check stays first in update, before the repeat and the soft drop.' });
