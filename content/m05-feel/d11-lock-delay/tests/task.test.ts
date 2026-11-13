import { expect } from 'expect';
import { COLS, LOCK_DELAY, MAX_LOCK_RESETS, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import { createRandom } from '../src/random.js';

const T = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const O = [
  [1, 1],
  [1, 1],
];
const BLUE = '#5aa9e6';
const BLOCK = '#f2a65a';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (shape, row, col) => ({ type: 'T', shape: shape.map((r) => [...r]), color: BLUE, rotation: 0, row, col });
const count = (grid) => grid.flat().filter((cell) => cell !== null).length;

function makeGame(p, grid = emptyGrid()) {
  const game = gameFile.createGame(createRandom(5));
  game.grid = grid;
  game.piece = p;
  return game;
}
/** Run the game for `ms` milliseconds, in 10 ms frames. */
function run(game, ms) {
  for (let t = 0; t < ms; t += 10) gameFile.update(game, 10);
}
const resting = () => makeGame(piece(T, ROWS - 2, 3)); // a T lying on the floor

// ---------- createGame ----------

test('a new game has a lock timer, a reset count and a lock delay', () => {
  const game = gameFile.createGame(createRandom(1));
  expect({ lockTimer: game.lockTimer, lockResets: game.lockResets, lockDelay: game.lockDelay }).toEqual({
    lockTimer: 0,
    lockResets: 0,
    lockDelay: LOCK_DELAY,
  });
}, { hint: 'Add three fields to the object createGame returns: lockTimer: 0, lockResets: 0 and lockDelay: LOCK_DELAY. Import LOCK_DELAY from config.js.' });

// ---------- the lock clock ----------

test('a resting piece does not lock straight away', () => {
  const game = resting();
  run(game, LOCK_DELAY - 10);
  expect(count(game.grid)).toBe(0);
  expect(game.piece.row).toBe(ROWS - 2);
  expect(game.lockTimer).toBe(LOCK_DELAY - 10);
}, { hint: 'While the piece is resting (its drop distance is 0), update adds dt to game.lockTimer and does nothing else. A refused gravity drop must no longer call landPiece.' });

test('a resting piece locks when the lock timer reaches the lock delay', () => {
  const game = resting();
  run(game, LOCK_DELAY);
  expect(count(game.grid)).toBe(4);
  expect(game.grid[ROWS - 1][4]).toBe(BLUE);
  expect(game.piece.row).toBe(0);
}, { hint: 'When game.lockTimer >= game.lockDelay, call landPiece(game). Exactly reaching the delay is enough.' });

test('update reads the delay from the game', () => {
  const game = resting();
  game.lockDelay = 100;
  run(game, 90);
  expect(count(game.grid)).toBe(0);
  run(game, 10);
  expect(count(game.grid)).toBe(4);
}, { hint: 'Compare with game.lockDelay, not the constant LOCK_DELAY. The preview, and later the game itself, may change it.' });

test('the drop timer does not pile up while the piece rests', () => {
  const game = resting();
  game.dropTimer = 350;
  run(game, 200);
  expect(game.dropTimer).toBe(0);
}, { hint: 'In the resting branch, set game.dropTimer = 0. Gravity has nothing to do there, and saved-up time would make the piece lurch when it next falls.' });

test('a falling piece falls as before, with the lock timer at 0', () => {
  const game = makeGame(piece(T, 2, 3));
  run(game, 1500);
  expect(game.piece.row).toBe(5);
  expect(game.lockTimer).toBe(0);
  expect(count(game.grid)).toBe(0);
}, { hint: 'In the falling branch: game.lockTimer = 0, then the drop timer and its loop exactly as they were.' });

test('a piece that falls and touches down waits the full delay from then', () => {
  const game = makeGame(piece(T, ROWS - 3, 3)); // one row above its resting place
  run(game, 500); // the drop
  expect(game.piece.row).toBe(ROWS - 2);
  run(game, LOCK_DELAY - 20);
  expect(count(game.grid)).toBe(0);
  run(game, 40);
  expect(count(game.grid)).toBe(4);
}, { hint: 'Touching down does not lock the piece. From the next update on, it is resting, and the lock timer counts up from 0.' });

test('a refused drop inside a long frame does not land the piece', () => {
  const game = makeGame(piece(T, ROWS - 4, 3));
  game.dropInterval = 20;
  gameFile.update(game, 100); // worth five drops; only two fit
  expect(game.piece.row).toBe(ROWS - 2);
  expect(count(game.grid)).toBe(0);
}, { hint: 'In the drop loop, when tryMove(game, 1, 0) is refused, stop the loop with break. Landing is the lock timer\'s job now.' });

// ---------- a new piece starts fresh ----------

test('landing puts the lock timer and the resets back to 0', () => {
  const game = resting();
  run(game, 300);
  gameFile.tryMove(game, 0, 1);
  expect(game.lockResets).toBe(1);
  run(game, LOCK_DELAY);
  expect(game.piece.row).toBe(0);
  expect({ lockTimer: game.lockTimer, lockResets: game.lockResets }).toEqual({ lockTimer: 0, lockResets: 0 });
}, { hint: 'When a new piece comes into play after a landing, set game.lockTimer = 0 and game.lockResets = 0.' });

test('a hold puts them back to 0 as well', () => {
  const game = resting();
  run(game, 300);
  gameFile.tryMove(game, 0, 1);
  run(game, 100);
  gameFile.holdPiece(game);
  expect({ lockTimer: game.lockTimer, lockResets: game.lockResets }).toEqual({ lockTimer: 0, lockResets: 0 });
}, { hint: 'A hold brings a new piece into play too. It needs the same two lines as a landing.' });

// ---------- moving restarts the wait ----------

test('a move that works restarts the wait and uses one reset', () => {
  const game = resting();
  run(game, 300);
  expect(gameFile.tryMove(game, 0, -1)).toBe(true);
  expect({ lockTimer: game.lockTimer, lockResets: game.lockResets }).toEqual({ lockTimer: 0, lockResets: 1 });
  run(game, LOCK_DELAY - 10);
  expect(count(game.grid)).toBe(0);
  run(game, 10);
  expect(count(game.grid)).toBe(4);
}, { hint: 'In tryMove, after the move has worked: if game.lockTimer > 0 and game.lockResets < MAX_LOCK_RESETS, set the timer to 0 and add one to lockResets.' });

test('a turn that works restarts the wait too', () => {
  const game = resting();
  run(game, 300);
  expect(gameFile.tryRotate(game, 1)).toBe(true);
  expect({ lockTimer: game.lockTimer, lockResets: game.lockResets }).toEqual({ lockTimer: 0, lockResets: 1 });
}, { hint: 'tryRotate needs the same lines as tryMove, after the turn has worked. One small function called from both keeps them the same.' });

test('a refused move or turn does not restart the wait', () => {
  const grid = emptyGrid();
  // A slot exactly as wide as the O, three rows deep: it can't move sideways down there.
  for (let row = ROWS - 3; row < ROWS; row++) {
    grid[row].fill(BLOCK);
    grid[row][4] = null;
    grid[row][5] = null;
  }
  const game = makeGame(piece(O, ROWS - 2, 4), grid);
  run(game, 300);
  expect(gameFile.tryMove(game, 0, -1)).toBe(false);
  expect(gameFile.tryMove(game, 0, 1)).toBe(false);
  expect(gameFile.tryMove(game, 1, 0)).toBe(false);
  expect({ lockTimer: game.lockTimer, lockResets: game.lockResets }).toEqual({ lockTimer: 300, lockResets: 0 });
}, { hint: 'Only restart the wait on the path where the move worked, after the piece has changed. A refused move returns false before that.' });

test('a move while falling uses no reset', () => {
  const game = makeGame(piece(T, 2, 3));
  run(game, 100);
  gameFile.tryMove(game, 0, -1);
  gameFile.tryRotate(game, 1);
  gameFile.tryMove(game, 1, 0);
  expect(game.lockResets).toBe(0);
  run(game, 1000); // gravity moves it too
  expect(game.lockResets).toBe(0);
}, { hint: 'The budget is only spent when game.lockTimer is above 0, which means the piece has been resting. Gravity\'s own moves happen while the timer is 0.' });

test('each piece gets MAX_LOCK_RESETS restarts and no more', () => {
  const game = resting();
  // Wiggle left and right, restarting the wait each time.
  for (let i = 0; i < MAX_LOCK_RESETS; i++) {
    run(game, 100);
    expect(gameFile.tryMove(game, 0, i % 2 ? 1 : -1)).toBe(true);
    expect(game.lockTimer).toBe(0);
  }
  expect(game.lockResets).toBe(MAX_LOCK_RESETS);
  // The budget is spent. The next move still works, and buys no time.
  run(game, 100);
  expect(gameFile.tryMove(game, 0, 1)).toBe(true);
  expect(game.lockTimer).toBe(100);
  expect(game.lockResets).toBe(MAX_LOCK_RESETS);
  run(game, LOCK_DELAY - 100);
  expect(count(game.grid)).toBe(4);
}, { hint: 'Before clearing the timer, check game.lockResets < MAX_LOCK_RESETS. With the budget spent, the piece may still move, and the lock timer keeps running.' });

test('a piece that slides off a ledge is falling again', () => {
  const grid = emptyGrid();
  for (let col = 0; col < 5; col++) grid[10][col] = BLOCK; // a ledge on the left half
  const game = makeGame(piece(O, 8, 3), grid); // resting on the end of the ledge
  run(game, 300);
  expect(game.lockTimer).toBe(300);
  gameFile.tryMove(game, 0, 1);
  gameFile.tryMove(game, 0, 1); // clear of the ledge
  run(game, 10);
  expect(game.lockTimer).toBe(0);
  run(game, 490);
  expect(game.piece.row).toBe(9); // one drop: it fell
  expect(count(game.grid)).toBe(5);
}, { hint: 'The state is decided fresh on every update. If the piece has room below it, it is falling: the lock timer is 0 and gravity runs.' });

test('a falling piece has no wait to remember, even with the budget spent', () => {
  const grid = emptyGrid();
  for (let col = 0; col < 5; col++) grid[10][col] = BLOCK;
  const game = makeGame(piece(O, 8, 4), grid); // on the very end of the ledge
  run(game, 300);
  game.lockResets = MAX_LOCK_RESETS; // no restarts left
  gameFile.tryMove(game, 0, 1); // off the ledge; the timer is not restarted by the move
  expect(game.lockTimer).toBe(300);
  run(game, 10);
  expect(game.lockTimer).toBe(0);
}, { hint: 'In the falling branch of update, set game.lockTimer = 0. It is the state that clears the timer here, not the move.' });

// ---------- the rest still works ----------

test('a hard drop still locks at once', () => {
  const game = makeGame(piece(T, 2, 3));
  gameFile.hardDrop(game);
  expect(count(game.grid)).toBe(4);
  expect(game.piece.row).toBe(0);
  expect({ lockTimer: game.lockTimer, lockResets: game.lockResets }).toEqual({ lockTimer: 0, lockResets: 0 });
}, { hint: 'hardDrop lands the piece itself and does not wait for the lock timer.' });

test('a row completed by the lock clock is cleared and counted', () => {
  const grid = emptyGrid();
  for (let col = 0; col < COLS; col++) if (col < 3 || col > 5) grid[ROWS - 1][col] = BLOCK;
  const game = makeGame(piece(T, ROWS - 2, 3), grid);
  run(game, LOCK_DELAY);
  expect(game.lines).toBe(1);
}, { hint: 'The lock timer lands the piece with landPiece, which locks, clears and counts as before.' });

test('nothing runs once the game is over', () => {
  const game = resting();
  game.over = true;
  run(game, 1000);
  expect({ lockTimer: game.lockTimer, blocks: count(game.grid) }).toEqual({ lockTimer: 0, blocks: 0 });
}, { hint: 'The game-over check stays first in update, before either clock.' });

test('the keys restart the wait through tryMove and tryRotate', () => {
  const game = resting();
  run(game, 200);
  input.handleKey(game, 'ArrowLeft');
  expect(game.lockResets).toBe(1);
  run(game, 200);
  input.handleKey(game, 'x');
  expect(game.lockResets).toBe(2);
  expect(game.lockTimer).toBe(0);
}, { hint: 'Nothing changes in src/input.js. The keys already go through tryMove and tryRotate.' });
