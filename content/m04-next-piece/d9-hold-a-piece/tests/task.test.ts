import { expect } from 'expect';
import { COLS, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import * as pieces from '../src/pieces.js';
import { createRandom } from '../src/random.js';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const copy = (m) => m.map((row) => [...row]);

/** A game with a known piece in play and a known queue. */
function makeGame(type = 'S', queue = ['I', 'T', 'O', 'Z', 'L', 'J', 'S', 'I']) {
  const game = gameFile.createGame(createRandom(1));
  game.piece = pieces.createPiece(type);
  game.queue.length = 0;
  game.queue.push(...queue);
  return game;
}

// ---------- createGame ----------

test('a new game has an empty pocket, and holding is allowed', () => {
  const game = gameFile.createGame(createRandom(1));
  expect({ hold: game.hold, canHold: game.canHold }).toEqual({ hold: null, canHold: true });
}, { hint: 'Add two fields to the object createGame returns: hold: null and canHold: true.' });

// ---------- holdPiece, empty pocket ----------

test('the first hold puts the piece\'s letter in the pocket', () => {
  const game = makeGame('S');
  expect(gameFile.holdPiece(game)).toBe(true);
  expect(game.hold).toBe('S');
}, { hint: 'Add holdPiece(game) to src/game.js and export it. The pocket stores game.piece.type, a letter, and a hold that happened returns true.' });

test('with an empty pocket, the next piece comes from the queue', () => {
  const game = makeGame('S', ['I', 'T', 'O', 'Z', 'L', 'J', 'S', 'I']);
  gameFile.holdPiece(game);
  expect(game.piece.type).toBe('I');
  expect(game.queue.slice(0, 3)).toEqual(['T', 'O', 'Z']);
  expect({ row: game.piece.row, shape: game.piece.shape }).toEqual({ row: 0, shape: pieces.SHAPES.I });
}, { hint: 'When game.hold was null there is nothing to swap back, so the new piece is createPiece(takeNext(game.queue, game.random)).' });

test('a hold switches holding off', () => {
  const game = makeGame('S');
  gameFile.holdPiece(game);
  expect(game.canHold).toBe(false);
}, { hint: 'After a hold that happened, set game.canHold = false.' });

// ---------- once per piece ----------

test('a second hold on the same piece is refused, and nothing changes', () => {
  const game = makeGame('S', ['I', 'T', 'O', 'Z', 'L', 'J', 'S', 'I']);
  gameFile.holdPiece(game);
  const pieceAfterFirst = game.piece;
  expect(gameFile.holdPiece(game)).toBe(false);
  expect(game.hold).toBe('S');
  expect(game.piece).toBe(pieceAfterFirst);
  expect(game.queue.slice(0, 3)).toEqual(['T', 'O', 'Z']);
  expect(game.canHold).toBe(false);
}, { hint: 'The first thing holdPiece does is check game.canHold. If it is false, return false straight away, before touching anything.' });

test('landing switches holding back on', () => {
  const game = makeGame('S');
  gameFile.holdPiece(game);
  game.piece = { ...game.piece, row: ROWS - 3 }; // well away from the top, so the next piece has room
  gameFile.landPiece(game);
  expect(game.canHold).toBe(true);
  expect(gameFile.holdPiece(game)).toBe(true);
}, { hint: 'In landPiece, once the next piece is in play, set game.canHold = true.' });

test('moving and turning do not switch holding back on', () => {
  const game = makeGame('S');
  gameFile.holdPiece(game);
  gameFile.tryMove(game, 1, 0);
  gameFile.tryMove(game, 0, -1);
  gameFile.tryRotate(game, 1);
  gameFile.update(game, 400);
  expect(game.canHold).toBe(false);
  expect(gameFile.holdPiece(game)).toBe(false);
}, { hint: 'Only a landing resets the flag. Nothing else should set canHold to true.' });

// ---------- holdPiece, full pocket ----------

test('with a piece in the pocket, the two swap', () => {
  const game = makeGame('T', ['O', 'Z', 'L', 'J', 'S', 'I', 'T', 'O']);
  game.hold = 'I';
  expect(gameFile.holdPiece(game)).toBe(true);
  expect(game.hold).toBe('T');
  expect(game.piece.type).toBe('I');
}, { hint: 'Keep the old letter in a variable before you overwrite game.hold. The new piece in play is createPiece of that old letter.' });

test('a swap does not touch the queue', () => {
  const game = makeGame('T', ['O', 'Z', 'L', 'J', 'S', 'I', 'T', 'O']);
  game.hold = 'I';
  gameFile.holdPiece(game);
  expect(game.queue).toEqual(['O', 'Z', 'L', 'J', 'S', 'I', 'T', 'O']);
}, { hint: 'takeNext is only for the empty-pocket case. When there is a letter in the pocket, the queue is left alone.' });

test('a piece comes back from the pocket fresh: at the top, unturned', () => {
  const game = makeGame('T');
  // Turn it, move it, and send it down the well before holding it.
  gameFile.tryMove(game, 1, 0);
  gameFile.tryMove(game, 1, 0);
  gameFile.tryRotate(game, 1);
  gameFile.tryMove(game, 0, 1);
  gameFile.holdPiece(game); // T into the pocket
  gameFile.landPiece(game);
  game.grid = emptyGrid();
  gameFile.holdPiece(game); // T back out
  expect(game.piece.type).toBe('T');
  expect(game.piece).toEqual(pieces.createPiece('T'));
}, { hint: 'Store only the letter, and make the returning piece with createPiece. A stored piece object would come back turned and half-way down the well.' });

test('the pocket only ever holds a letter', () => {
  const game = makeGame('Z');
  gameFile.tryRotate(game, 1);
  gameFile.holdPiece(game);
  expect(game.hold).toBe('Z');
  expect(pieces.SHAPES.Z).toEqual(copy(pieces.createPiece('Z').shape));
}, { hint: 'game.hold = game.piece.type. Not the piece, and not its shape.' });

test('hold, land, hold, land: the pocket and the queue stay in step', () => {
  const game = makeGame('S', ['I', 'T', 'O', 'Z', 'L', 'J', 'S', 'I']);
  const seen = [];
  const step = (fn) => {
    fn(game);
    game.grid = emptyGrid();
    game.over = false;
    seen.push(`${game.hold ?? '-'}/${game.piece.type}`);
  };
  step(gameFile.holdPiece); // S to the pocket, I from the queue
  step(gameFile.landPiece); // I lands, T from the queue
  step(gameFile.holdPiece); // T to the pocket, S back out
  step(gameFile.landPiece); // S lands, O from the queue
  step(gameFile.holdPiece); // O to the pocket, T back out
  expect(seen).toEqual(['S/I', 'S/T', 'T/S', 'T/O', 'O/T']);
}, { hint: 'Each line of this story is hold/piece-in-play. Follow it by hand against your holdPiece: where does each new piece come from?' });

// ---------- game over ----------

test('a hold ends the game when the new piece has no room', () => {
  const game = makeGame('S', ['I', 'T', 'O', 'Z', 'L', 'J', 'S', 'I']);
  for (let row = 0; row < 3; row++) for (let col = 0; col < COLS - 1; col++) game.grid[row][col] = '#f2a65a';
  expect(gameFile.holdPiece(game)).toBe(true);
  expect(game.over).toBe(true);
}, { hint: 'A piece that comes into play from a hold is checked like one that comes after a landing: if collides(game.grid, game.piece), then game.over = true.' });

test('a hold with room does not end the game', () => {
  const game = makeGame('S');
  gameFile.holdPiece(game);
  expect(game.over).toBe(false);
}, { hint: 'game.over only becomes true when the new piece collides where it starts.' });

test('hold is refused once the game is over', () => {
  const game = makeGame('S', ['I', 'T', 'O', 'Z', 'L', 'J', 'S', 'I']);
  game.over = true;
  expect(gameFile.holdPiece(game)).toBe(false);
  expect({ hold: game.hold, type: game.piece.type, canHold: game.canHold }).toEqual({ hold: null, type: 'S', canHold: true });
}, { hint: 'There are two reasons to refuse: canHold is false, or game.over is true.' });

// ---------- the rest still works ----------

test('landing still deals from the queue, and counts lines', () => {
  const game = makeGame('O', ['I', 'T', 'O', 'Z', 'L', 'J', 'S', 'I']);
  game.piece = { ...game.piece, row: ROWS - 2, col: 0 };
  for (let col = 2; col < COLS; col++) {
    game.grid[ROWS - 1][col] = '#f2a65a';
    game.grid[ROWS - 2][col] = '#f2a65a';
  }
  gameFile.landPiece(game);
  expect(game.lines).toBe(2);
  expect(game.piece.type).toBe('I');
  expect(game.over).toBe(false);
}, { hint: 'landPiece keeps everything it did before. It only gains one line, for canHold.' });

// ---------- keys ----------

test('c and Shift hold the piece', () => {
  const a = makeGame('S');
  input.handleKey(a, 'c');
  expect(a.hold).toBe('S');
  const b = makeGame('Z');
  input.handleKey(b, 'Shift');
  expect(b.hold).toBe('Z');
}, { hint: 'In src/input.js, \'c\' and \'Shift\' both ask for holdPiece(game). Import it from game.js.' });

test('the other keys still do what they did', () => {
  const game = makeGame('T');
  input.handleKey(game, 'ArrowDown');
  input.handleKey(game, 'ArrowLeft');
  input.handleKey(game, 'ArrowUp');
  for (const key of ['C', 'h', ' ', 'Enter']) input.handleKey(game, key);
  expect(game.hold).toBe(null);
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: 1, col: 2 });
  expect(game.piece.shape).toEqual([[0, 1, 0], [0, 1, 1], [0, 1, 0]]);
}, { hint: 'Add the two new keys beside the old ones. Key names are exact: \'c\' is not \'C\'.' });
