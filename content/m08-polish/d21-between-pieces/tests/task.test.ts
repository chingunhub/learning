import { expect } from 'expect';
import { COLS, ENTRY_DELAY, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import * as pieces from '../src/pieces.js';
import { createRandom } from '../src/random.js';

const O = [
  [1, 1],
  [1, 1],
];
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
const BLOCK = '#f2a65a';
const B = ROWS - 1;

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const count = (grid) => grid.flat().filter((cell) => cell !== null).length;
const oPiece = (row, col) => ({ type: 'O', shape: O.map((r) => [...r]), color: '#7bd389', rotation: 0, row, col });

/** A started game with an O resting on the floor, gravity out of the way, and known pieces to come. */
function makeGame(queue = ['T', 'S', 'I', 'O', 'Z', 'L', 'J', 'T']) {
  const game = gameFile.createGame(createRandom(71));
  gameFile.startGame(game);
  game.grid = emptyGrid();
  game.piece = oPiece(ROWS - 2, 0);
  game.queue.length = 0;
  game.queue.push(...queue);
  game.dropInterval = 100000;
  game.entryDelay = 100;
  game.clearDelay = 100;
  game.repeatDelay = 100;
  game.repeatInterval = 50;
  return game;
}
/** Land the piece in play. With nothing to clear, the next piece is now waiting to enter. */
function land(game) {
  gameFile.landPiece(game);
  return game;
}
function run(game, ms) {
  for (let t = 0; t < ms; t += 10) gameFile.update(game, 10);
}
const state = (game) => gameFile.gameState(game);

// ---------- createGame and gameState ----------

test('a new game has no entry delay running, and an empty buffer', () => {
  const game = gameFile.createGame(createRandom(1));
  expect({ entryTimer: game.entryTimer, entryDelay: game.entryDelay, buffer: game.buffer }).toEqual({
    entryTimer: null,
    entryDelay: ENTRY_DELAY,
    buffer: { turn: 0, hold: false },
  });
}, { hint: 'Add three fields to the object createGame returns: entryTimer: null, entryDelay: ENTRY_DELAY and buffer: { turn: 0, hold: false }.' });

test('the first piece of a game is in play at once', () => {
  const game = gameFile.createGame(createRandom(1));
  gameFile.startGame(game);
  expect(state(game)).toBe('playing');
}, { hint: 'entryTimer starts as null, which means "not entering". Only a landing starts the delay.' });

test('gameState names the entering state, after the others', () => {
  const game = makeGame();
  game.entryTimer = 0;
  expect(state(game)).toBe('entering');
  game.entryTimer = 40;
  expect(state(game)).toBe('entering');
  game.clearing = { rows: [B], timer: 0, spin: false };
  expect(state(game)).toBe('clearing');
  game.paused = true;
  expect(state(game)).toBe('paused');
}, { hint: 'In gameState, after the clearing check: if game.entryTimer !== null, return \'entering\'. A timer of 0 is still entering, so compare with null and do not just test whether it is truthy.' });

// ---------- the delay ----------

test('a landing places the next piece and starts the entry delay', () => {
  const game = land(makeGame());
  expect(state(game)).toBe('entering');
  expect(game.entryTimer).toBe(0);
  expect(game.piece.type).toBe('T');
  expect(game.piece.row).toBe(0);
  expect(game.canHold).toBe(true);
}, { hint: 'At the very end of the code that finishes a landing, after the next piece has been placed: game.entryTimer = 0.' });

test('the waiting piece does not fall, and nothing locks, during the delay', () => {
  const game = land(makeGame());
  game.dropInterval = 10;
  run(game, 90);
  expect(game.piece.row).toBe(0);
  expect(game.entryTimer).toBe(90);
  expect(count(game.grid)).toBe(4);
}, { hint: 'In update, when the state is \'entering\': add dt to game.entryTimer, and return before gravity.' });

test('when the delay is over the piece is in play', () => {
  const game = land(makeGame());
  game.dropInterval = 10;
  run(game, 100);
  expect(state(game)).toBe('playing');
  expect(game.entryTimer).toBe(null);
  expect(game.piece.row).toBe(0);
  run(game, 30);
  expect(game.piece.row).toBe(3);
}, { hint: 'When game.entryTimer >= game.entryDelay, set it back to null. From the next update the state is \'playing\' and gravity runs.' });

test('update reads the length of the delay from the game', () => {
  const game = land(makeGame());
  game.entryDelay = 300;
  run(game, 290);
  expect(state(game)).toBe('entering');
  run(game, 10);
  expect(state(game)).toBe('playing');
}, { hint: 'Compare the timer with game.entryDelay, not the constant ENTRY_DELAY.' });

test('after a clear, the beat comes first and the entry delay second', () => {
  const game = makeGame();
  for (let col = 2; col < COLS; col++) {
    game.grid[B][col] = BLOCK;
    game.grid[B - 1][col] = BLOCK;
  }
  land(game);
  expect(state(game)).toBe('clearing');
  run(game, 100);
  expect(state(game)).toBe('entering');
  expect(game.lines).toBe(2);
  run(game, 100);
  expect(state(game)).toBe('playing');
}, { hint: 'The entry delay starts when the second half of the landing has finished, which after a clear is when the beat ends.' });

test('a piece from the hold pocket is in play at once', () => {
  const game = makeGame();
  game.piece = pieces.createPiece('L');
  gameFile.holdPiece(game);
  expect(state(game)).toBe('playing');
  expect(game.piece.type).toBe('T');
}, { hint: 'Only a landing sets game.entryTimer = 0. If that line is inside the function that places any new piece, a hold gets the delay too.' });

test('a game that ends when the next piece is placed is over, not entering', () => {
  const game = makeGame();
  for (let row = 0; row < 3; row++) for (let col = 2; col < COLS - 1; col++) game.grid[row][col] = BLOCK;
  land(game);
  expect(state(game)).toBe('over');
}, { hint: 'gameState checks game.over first, so a game that has ended is over whatever the entry timer says.' });

// ---------- buffered turns and holds ----------

test('a turn key pressed during the delay turns the piece as it enters', () => {
  const game = land(makeGame());
  input.handleKey(game, 'x');
  expect(game.buffer.turn).toBe(1);
  expect(game.piece.shape).toEqual(T_UP); // nothing has turned yet
  run(game, 100);
  expect(game.piece.shape).toEqual(T_RIGHT);
}, { hint: 'In handleKey, when the state is \'entering\', a turn key sets game.buffer.turn and does nothing else. When the piece enters, update calls tryRotate(game, turn).' });

test('each turn key buffers its own turn, and the last one pressed wins', () => {
  const expectTurn = (keys, shape) => {
    const game = land(makeGame());
    for (const key of keys) input.handleKey(game, key);
    run(game, 100);
    expect(game.piece.shape).toEqual(shape);
  };
  expectTurn(['ArrowUp'], T_RIGHT);
  expectTurn(['z'], T_LEFT);
  expectTurn(['a'], T_DOWN);
  expectTurn(['x', 'z'], T_LEFT);
  expectTurn(['z', 'a', 'x'], T_RIGHT);
}, { hint: 'ArrowUp and x buffer 1, z buffers -1, a buffers 2. Each press overwrites game.buffer.turn, so the most recent one is what happens.' });

test('the buffer is used once: the piece after next is not turned', () => {
  const game = land(makeGame());
  input.handleKey(game, 'x');
  run(game, 100);
  expect(game.buffer).toEqual({ turn: 0, hold: false });
  game.piece = oPiece(ROWS - 4, 0);
  land(game);
  run(game, 100);
  expect(game.piece.type).toBe('S');
  expect(game.piece.shape).toEqual(pieces.SHAPES.S);
}, { hint: 'When the piece enters, read the buffer into local variables, set game.buffer back to { turn: 0, hold: false }, and then act on the variables.' });

test('a hold key pressed during the delay holds the piece as it enters', () => {
  const game = land(makeGame());
  input.handleKey(game, 'c');
  expect(game.buffer.hold).toBe(true);
  expect(game.hold).toBe(null); // not yet
  run(game, 100);
  expect(game.hold).toBe('T');
  expect(game.piece.type).toBe('S');
  expect(game.canHold).toBe(false);
  expect(state(game)).toBe('playing');
}, { hint: 'c and Shift set game.buffer.hold = true between pieces. When the piece enters, a buffered hold calls holdPiece(game).' });

test('a buffered hold and turn: the piece that comes out is the one turned', () => {
  const game = land(makeGame(['S', 'T', 'I', 'O', 'Z', 'L', 'J', 'S']));
  input.handleKey(game, 'x');
  input.handleKey(game, 'Shift');
  run(game, 100);
  expect(game.hold).toBe('S');
  expect(game.piece.type).toBe('T');
  expect(game.piece.shape).toEqual(T_RIGHT);
}, { hint: 'Apply the hold first, then the turn. Turning first would turn the piece that is about to go into the pocket, where only its letter is kept.' });

test('keys pressed during the beat are remembered through to the entry', () => {
  const game = makeGame();
  for (let col = 2; col < COLS; col++) game.grid[B][col] = BLOCK;
  game.piece = { type: 'O', shape: [[1, 1]], color: '#7bd389', rotation: 0, row: B, col: 0 };
  land(game);
  expect(state(game)).toBe('clearing');
  input.handleKey(game, 'z');
  run(game, 100); // the beat ends
  expect(state(game)).toBe('entering');
  expect(game.buffer.turn).toBe(-1);
  run(game, 100);
  expect(game.piece.shape).toEqual(T_LEFT);
}, { hint: 'The same buffering applies in the \'clearing\' state. The buffer is only emptied when a piece enters.' });

test('the space bar between pieces does nothing', () => {
  const game = land(makeGame());
  const blocks = count(game.grid);
  input.handleKey(game, ' ');
  expect(count(game.grid)).toBe(blocks);
  expect(state(game)).toBe('entering');
  expect(game.buffer).toEqual({ turn: 0, hold: false });
  run(game, 100);
  expect(count(game.grid)).toBe(blocks);
}, { hint: 'A hard drop is not buffered. Between pieces, the space bar is simply ignored.' });

// ---------- held keys between pieces ----------

test('an arrow pressed during the delay is recorded as held, and moves nothing', () => {
  const game = land(makeGame());
  const col = game.piece.col;
  game.moveTimer = 70; // left over from an earlier key
  input.handleKey(game, 'ArrowLeft');
  expect({ moveDir: game.moveDir, moveTimer: game.moveTimer, col: game.piece.col }).toEqual({ moveDir: -1, moveTimer: 0, col });
  input.handleKey(game, 'ArrowDown');
  expect({ softDrop: game.softDrop, row: game.piece.row }).toEqual({ softDrop: true, row: 0 });
}, { hint: 'Between pieces, left and right set game.moveDir and game.moveTimer as usual, and down sets game.softDrop, without calling tryMove.' });

test('a direction held through the delay sets the piece off the moment it is in play', () => {
  const game = land(makeGame());
  const col = game.piece.col;
  input.handleKey(game, 'ArrowRight');
  run(game, 100); // the delay: the timer charges to the repeat delay
  expect(game.piece.col).toBe(col);
  gameFile.update(game, 10); // the first update of play
  expect(game.piece.col).toBe(col + 1);
  run(game, 50);
  expect(game.piece.col).toBe(col + 2);
}, { hint: 'While the state is \'clearing\' or \'entering\' and a direction is held, update adds dt to game.moveTimer. By the time the piece enters, the timer has reached the repeat delay, so the first repeat fires at once.' });

test('the charge stops at the repeat delay, so the piece does not leap', () => {
  const game = land(makeGame());
  game.entryDelay = 400;
  const col = game.piece.col;
  input.handleKey(game, 'ArrowRight');
  run(game, 400);
  expect(game.moveTimer).toBe(game.repeatDelay);
  gameFile.update(game, 10);
  expect(game.piece.col).toBe(col + 1);
}, { hint: 'game.moveTimer = Math.min(game.moveTimer + dt, game.repeatDelay). Without the cap, a long wait saves up several repeats and they all fire together.' });

test('a held direction charges during the beat as well', () => {
  const game = makeGame();
  for (let col = 2; col < COLS; col++) game.grid[B][col] = BLOCK;
  game.piece = { type: 'O', shape: [[1, 1]], color: '#7bd389', rotation: 0, row: B, col: 0 };
  land(game);
  expect(state(game)).toBe('clearing');
  input.handleKey(game, 'ArrowRight');
  run(game, 90);
  expect(state(game)).toBe('clearing');
  expect(game.moveTimer).toBe(90);
}, { hint: 'The charge applies in both between-pieces states: \'clearing\' and \'entering\'.' });

test('a direction held from before the landing keeps charging through it', () => {
  const game = makeGame();
  game.piece = oPiece(ROWS - 2, 4);
  input.handleKey(game, 'ArrowLeft'); // col 3, and left is held
  land(game);
  const col = game.piece.col;
  run(game, 100);
  gameFile.update(game, 10);
  expect(game.piece.col).toBe(col - 1);
}, { hint: 'Landing leaves game.moveDir and game.moveTimer alone, and the charge between pieces carries the timer on.' });

test('a key let go during the delay is let go', () => {
  const game = land(makeGame());
  const col = game.piece.col;
  input.handleKey(game, 'ArrowRight');
  input.handleKey(game, 'ArrowDown');
  input.releaseKey(game, 'ArrowRight');
  input.releaseKey(game, 'ArrowDown');
  expect({ moveDir: game.moveDir, softDrop: game.softDrop }).toEqual({ moveDir: 0, softDrop: false });
  run(game, 200);
  expect(game.piece.col).toBe(col);
}, { hint: 'releaseKey has no gate: it works in every state.' });

// ---------- pausing between pieces ----------

test('the game can be paused during the entry delay', () => {
  const game = land(makeGame());
  run(game, 40);
  input.handleKey(game, 'p');
  expect(state(game)).toBe('paused');
  run(game, 1000);
  expect(game.entryTimer).toBe(40);
  input.handleKey(game, 'p');
  expect(state(game)).toBe('entering');
  run(game, 60);
  expect(state(game)).toBe('playing');
}, { hint: 'togglePause pauses from \'playing\', \'clearing\' and \'entering\'. Resuming goes back to whichever of those the game was in, because the timers are untouched.' });

test('the game can be paused during the beat', () => {
  const game = makeGame();
  for (let col = 2; col < COLS; col++) game.grid[B][col] = BLOCK;
  game.piece = { type: 'O', shape: [[1, 1]], color: '#7bd389', rotation: 0, row: B, col: 0 };
  land(game);
  gameFile.togglePause(game);
  expect(state(game)).toBe('paused');
  gameFile.togglePause(game);
  expect(state(game)).toBe('clearing');
}, { hint: 'The \'clearing\' state is one of the three that togglePause pauses from.' });

test('pausing still does nothing on the title or after the end', () => {
  const title = gameFile.createGame(createRandom(2));
  gameFile.togglePause(title);
  expect(title.paused).toBe(false);
  const over = makeGame();
  over.over = true;
  gameFile.togglePause(over);
  expect(over.paused).toBe(false);
}, { hint: 'Only the three states in which a game is under way can be paused.' });

// ---------- the rest still works ----------

test('while playing, every key does what it did', () => {
  const game = makeGame();
  game.piece = { ...pieces.createPiece('T'), row: 5 };
  input.handleKey(game, 'x');
  expect(game.piece.shape).toEqual(T_RIGHT);
  expect(game.buffer).toEqual({ turn: 0, hold: false });
  input.handleKey(game, 'ArrowLeft');
  expect(game.piece.col).toBe(2);
  input.handleKey(game, 'c');
  expect(game.hold).toBe('T');
}, { hint: 'The buffering branch is only for \'clearing\' and \'entering\'. In \'playing\' the keys act at once, as before.' });

test('a restart clears the delay and the buffer', () => {
  const game = land(makeGame());
  input.handleKey(game, 'x');
  input.handleKey(game, 'c');
  game.over = true;
  input.handleKey(game, 'Enter');
  expect({ state: state(game), entryTimer: game.entryTimer, buffer: game.buffer }).toEqual({
    state: 'playing',
    entryTimer: null,
    buffer: { turn: 0, hold: false },
  });
}, { hint: 'startGame refills the game from createGame, which makes a fresh buffer and a null timer.' });

test('a whole sequence: drop, wait, enter turned, drop again', () => {
  const game = makeGame();
  game.piece = oPiece(2, 0);
  input.handleKey(game, ' '); // the O drops and locks
  expect(state(game)).toBe('entering');
  input.handleKey(game, 'a');
  run(game, 100);
  expect(state(game)).toBe('playing');
  expect(game.piece.shape).toEqual(T_DOWN);
  input.handleKey(game, ' '); // the T drops and locks
  expect(count(game.grid)).toBe(8);
  expect(state(game)).toBe('entering');
}, { hint: 'This is the whole feature in one go: a hard drop ends in the entry delay, a key pressed there is buffered, and the next piece enters with it applied.' });
