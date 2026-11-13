import { expect } from 'expect';
import { fakeContext } from '@blockfall/kit';
import { CELL, COLS, EMPTY, LOCK_DELAY, MESSAGES, ROWS, TEXT_COLOR, VEIL } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import { createRandom } from '../src/random.js';
import * as render from '../src/render.js';

const O = [
  [1, 1],
  [1, 1],
];
const GREEN = '#7bd389';
const BLOCK = '#f2a65a';
const WIDTH = COLS * CELL;
const HEIGHT = ROWS * CELL;

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (row, col) => ({ type: 'O', shape: O.map((r) => [...r]), color: GREEN, rotation: 0, row, col });
const count = (grid) => grid.flat().filter((cell) => cell !== null).length;
const lower = (s) => String(s).trim().toLowerCase();

/** A fresh game, on the title. */
const titleGame = () => gameFile.createGame(createRandom(21));
/** A game that has been started, with an O high in an empty well. */
function playingGame() {
  const game = titleGame();
  gameFile.startGame(game);
  game.grid = emptyGrid();
  game.piece = piece(2, 4);
  return game;
}
function run(game, ms) {
  for (let t = 0; t < ms; t += 10) gameFile.update(game, 10);
}
/** Everything about a game that should stand still while it isn't being played. */
const frozen = (game) =>
  JSON.stringify({
    row: game.piece.row,
    col: game.piece.col,
    shape: game.piece.shape,
    blocks: count(game.grid),
    dropTimer: game.dropTimer,
    lockTimer: game.lockTimer,
    moveTimer: game.moveTimer,
    hold: game.hold,
    score: game.score,
    queue: game.queue,
  });

// ---------- createGame and gameState ----------

test('a new game has not started and is not paused', () => {
  const game = titleGame();
  expect({ started: game.started, paused: game.paused, over: game.over }).toEqual({ started: false, paused: false, over: false });
}, { hint: 'Add two fields to the object createGame returns: started: false and paused: false.' });

test('gameState names the four states', () => {
  const game = titleGame();
  expect(gameFile.gameState(game)).toBe('title');
  game.started = true;
  expect(gameFile.gameState(game)).toBe('playing');
  game.paused = true;
  expect(gameFile.gameState(game)).toBe('paused');
  game.paused = false;
  game.over = true;
  expect(gameFile.gameState(game)).toBe('over');
}, { hint: 'Add gameState(game) to src/game.js and export it. Four checks, in the order of the brief\'s table, each returning a string: \'over\', \'title\', \'paused\', \'playing\'.' });

test('gameState checks in a fixed order: over wins, then title, then paused', () => {
  expect(gameFile.gameState({ over: true, started: true, paused: true })).toBe('over');
  expect(gameFile.gameState({ over: true, started: false, paused: false })).toBe('over');
  expect(gameFile.gameState({ over: false, started: false, paused: true })).toBe('title');
}, { hint: 'Ask about game.over first, then game.started, then game.paused. The first check that fits decides the answer.' });

test('gameState only looks', () => {
  const game = titleGame();
  const before = frozen(game);
  gameFile.gameState(game);
  expect(frozen(game)).toBe(before);
  expect(game.started).toBe(false);
}, { hint: 'gameState answers a question. It changes nothing on the game.' });

// ---------- startGame ----------

test('startGame starts a game from the title', () => {
  const game = titleGame();
  gameFile.startGame(game);
  expect(gameFile.gameState(game)).toBe('playing');
}, { hint: 'Add startGame(game) to src/game.js and export it. On the title, it sets game.started = true.' });

test('startGame does nothing to a game that is being played or is paused', () => {
  const game = playingGame();
  run(game, 700);
  game.score = 1234;
  const before = frozen(game);
  gameFile.startGame(game);
  expect(frozen(game)).toBe(before);
  gameFile.togglePause(game);
  gameFile.startGame(game);
  expect(gameFile.gameState(game)).toBe('paused');
  expect(frozen(game)).toBe(before);
}, { hint: 'Only two states react to startGame: \'title\' and \'over\'. A game in play must not be wiped by a stray Enter.' });

test('startGame after the end gives a fresh game, already playing', () => {
  const game = playingGame();
  game.grid[ROWS - 1][0] = BLOCK;
  game.score = 900;
  game.lines = 23;
  game.level = 3;
  game.dropInterval = 320;
  game.hold = 'T';
  game.over = true;
  gameFile.startGame(game);
  expect(gameFile.gameState(game)).toBe('playing');
  expect({ score: game.score, lines: game.lines, level: game.level, dropInterval: game.dropInterval, hold: game.hold }).toEqual({
    score: 0,
    lines: 0,
    level: 1,
    dropInterval: 500,
    hold: null,
  });
  expect(count(game.grid)).toBe(0);
  expect(game.piece.row).toBe(0);
}, { hint: 'When the state is \'over\': Object.assign(game, createGame(game.random)) refills the game with fresh values. Then set game.started = true, because a fresh game sits on the title.' });

test('a restart refills the same object, and keeps its random', () => {
  const random = createRandom(5);
  const game = gameFile.createGame(random);
  const same = game;
  gameFile.startGame(game);
  game.over = true;
  gameFile.startGame(game);
  expect(same.over).toBe(false);
  expect(same.started).toBe(true);
  expect(game.random).toBe(random);
}, { hint: 'Do not make a new object for the caller to pick up: they are still holding the old one. Object.assign changes the object in place. Pass game.random to createGame so the restart uses the same source of luck.' });

// ---------- togglePause ----------

test('togglePause pauses a game in play, and resumes a paused one', () => {
  const game = playingGame();
  gameFile.togglePause(game);
  expect(gameFile.gameState(game)).toBe('paused');
  gameFile.togglePause(game);
  expect(gameFile.gameState(game)).toBe('playing');
}, { hint: 'Add togglePause(game) to src/game.js and export it. While playing it sets game.paused = true; while paused it sets it back to false.' });

test('togglePause does nothing on the title or after the end', () => {
  const title = titleGame();
  gameFile.togglePause(title);
  expect({ state: gameFile.gameState(title), paused: title.paused }).toEqual({ state: 'title', paused: false });
  const over = playingGame();
  over.over = true;
  gameFile.togglePause(over);
  expect({ state: gameFile.gameState(over), paused: over.paused }).toEqual({ state: 'over', paused: false });
}, { hint: 'Ask gameState first, and act only on \'playing\' and \'paused\'. A game paused on the title would start out frozen.' });

// ---------- update ----------

test('nothing moves on the title', () => {
  const game = titleGame();
  const before = frozen(game);
  run(game, 3000);
  expect(frozen(game)).toBe(before);
}, { hint: 'The first line of update: if gameState(game) is not \'playing\', return. That replaces the old check of game.over.' });

test('nothing moves while paused, and the game carries on from where it was', () => {
  const game = playingGame();
  run(game, 380);
  gameFile.togglePause(game);
  const before = frozen(game);
  run(game, 5000);
  expect(frozen(game)).toBe(before);
  gameFile.togglePause(game);
  run(game, 110);
  expect(game.dropTimer).toBe(490);
  run(game, 10);
  expect(game.piece.row).toBe(3);
}, { hint: 'A paused update returns before it touches any timer. On resume, the drop timer still holds what it held.' });

test('a held key does not run the piece while paused', () => {
  const game = playingGame();
  input.handleKey(game, 'ArrowRight');
  const col = game.piece.col;
  gameFile.togglePause(game);
  run(game, 1000);
  expect(game.piece.col).toBe(col);
}, { hint: 'The state check comes before everything in update, the key repeat included.' });

test('a game in play still plays', () => {
  const game = playingGame();
  game.piece = piece(ROWS - 2, 4);
  run(game, LOCK_DELAY + 10);
  expect(count(game.grid)).toBe(4);
  expect(game.piece.row).toBe(0);
}, { hint: 'While the state is \'playing\', update does everything it did before.' });

// ---------- handleKey ----------

test('Enter starts the game', () => {
  const game = titleGame();
  input.handleKey(game, 'Enter');
  expect(gameFile.gameState(game)).toBe('playing');
}, { hint: 'In handleKey, \'Enter\' asks for startGame(game). Handle it before the line that turns other keys away.' });

test('p and Escape pause and resume', () => {
  const game = playingGame();
  input.handleKey(game, 'p');
  expect(gameFile.gameState(game)).toBe('paused');
  input.handleKey(game, 'p');
  expect(gameFile.gameState(game)).toBe('playing');
  input.handleKey(game, 'Escape');
  expect(gameFile.gameState(game)).toBe('paused');
  input.handleKey(game, 'Escape');
  expect(gameFile.gameState(game)).toBe('playing');
}, { hint: '\'p\' and \'Escape\' both ask for togglePause(game), and they have to work while paused too, so they go above the gate.' });

test('the playing keys do nothing on the title', () => {
  const game = titleGame();
  const before = frozen(game);
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'x', 'z', 'c', 'Shift', ' ']) input.handleKey(game, key);
  expect(frozen(game)).toBe(before);
  expect({ moveDir: game.moveDir, softDrop: game.softDrop }).toEqual({ moveDir: 0, softDrop: false });
}, { hint: 'After Enter and the pause keys, one line turns every other key away: if gameState(game) is not \'playing\', return.' });

test('the playing keys do nothing while paused', () => {
  const game = playingGame();
  input.handleKey(game, 'p');
  const before = frozen(game);
  for (const key of ['ArrowLeft', 'ArrowDown', 'x', 'c', ' ']) input.handleKey(game, key);
  expect(frozen(game)).toBe(before);
  expect(gameFile.gameState(game)).toBe('paused');
}, { hint: 'The gate in handleKey covers every key below it, the hard drop and hold included.' });

test('the pause key on the same press does not also move the piece', () => {
  const game = playingGame();
  const before = frozen(game);
  input.handleKey(game, 'p');
  input.handleKey(game, 'p');
  expect(frozen(game)).toBe(before);
}, { hint: 'Pausing and resuming change game.paused and nothing else.' });

test('Enter after the end starts a fresh game', () => {
  const game = playingGame();
  game.score = 500;
  game.over = true;
  input.handleKey(game, ' ');
  expect(game.score).toBe(500);
  input.handleKey(game, 'Enter');
  expect({ state: gameFile.gameState(game), score: game.score }).toEqual({ state: 'playing', score: 0 });
}, { hint: 'Enter calls startGame, which refills a finished game and starts it.' });

test('the playing keys still work while playing', () => {
  const game = playingGame();
  input.handleKey(game, 'ArrowLeft');
  input.handleKey(game, 'ArrowDown');
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: 3, col: 3 });
  input.handleKey(game, ' ');
  expect(count(game.grid)).toBe(4);
}, { hint: 'Below the gate, nothing changes: every key does what it did in the earlier drills.' });

test('a key let go during a pause is still let go', () => {
  const game = playingGame();
  input.handleKey(game, 'ArrowRight');
  input.handleKey(game, 'ArrowDown');
  input.handleKey(game, 'p');
  input.releaseKey(game, 'ArrowRight');
  input.releaseKey(game, 'ArrowDown');
  expect({ moveDir: game.moveDir, softDrop: game.softDrop }).toEqual({ moveDir: 0, softDrop: false });
}, { hint: 'releaseKey has no gate. If it ignored releases during a pause, the piece would run off by itself on resume.' });

// ---------- drawOverlay ----------

test('drawOverlay draws nothing while the game is being played', () => {
  const game = playingGame();
  const ctx = fakeContext();
  render.drawGrid(ctx, game.grid);
  render.drawOverlay(ctx, game);
  expect(ctx.texts).toEqual([]);
  expect(ctx.colorAt(15, 15)).toBe(EMPTY);
}, { hint: 'Add drawOverlay(ctx, game) to src/render.js and export it. If gameState(game) is \'playing\', return before drawing anything.' });

test('the overlay veils the whole well when the game is not being played', () => {
  for (const make of [titleGame, () => Object.assign(playingGame(), { paused: true }), () => Object.assign(playingGame(), { over: true })]) {
    const game = make();
    const ctx = fakeContext();
    render.drawGrid(ctx, game.grid);
    render.drawOverlay(ctx, game);
    for (const [x, y] of [[5, 5], [WIDTH - 5, 5], [5, HEIGHT - 5], [WIDTH - 5, HEIGHT - 5], [WIDTH / 2, HEIGHT / 3]]) {
      expect(ctx.colorAt(x, y)).toBe(lower(VEIL));
    }
  }
}, { hint: 'Set ctx.fillStyle = VEIL and fill a rectangle from (0, 0) that is COLS * CELL wide and ROWS * CELL tall.' });

test('the overlay shows the message for the state', () => {
  const cases = [
    [titleGame(), MESSAGES.title],
    [Object.assign(playingGame(), { paused: true }), MESSAGES.paused],
    [Object.assign(playingGame(), { over: true }), MESSAGES.over],
  ];
  for (const [game, message] of cases) {
    const ctx = fakeContext();
    render.drawOverlay(ctx, game);
    expect(ctx.texts.map((t) => t.text)).toEqual([message]);
  }
}, { hint: 'The text is MESSAGES[state], where state is what gameState returned. One fillText call, with the message for that state.' });

test('the message is centred in the well, in TEXT_COLOR', () => {
  const ctx = fakeContext();
  render.drawOverlay(ctx, titleGame());
  const [text] = ctx.texts;
  expect(text.color).toBe(lower(TEXT_COLOR));
  expect(ctx.textAlign).toBe('center');
  expect(text.x).toBe(WIDTH / 2);
  expect(Math.abs(text.y - HEIGHT / 2)).toBeLessThanOrEqual(CELL);
}, { hint: 'Before fillText: ctx.fillStyle = TEXT_COLOR and ctx.textAlign = \'center\'. Then the text goes at x = (COLS * CELL) / 2 and y = (ROWS * CELL) / 2.' });

test('the text is drawn after the veil, not under it', () => {
  const ctx = fakeContext();
  render.drawOverlay(ctx, titleGame());
  const names = ctx.calls.map((c) => c.name);
  expect(names.indexOf('fillRect')).toBeGreaterThanOrEqual(0);
  expect(names.lastIndexOf('fillRect')).toBeLessThan(names.indexOf('fillText'));
}, { hint: 'Later paint covers earlier paint. Fill the veil first, then write the text on top of it.' });

test('drawOverlay changes nothing in the game', () => {
  const game = titleGame();
  const before = frozen(game);
  render.drawOverlay(fakeContext(), game);
  expect(frozen(game)).toBe(before);
  expect(gameFile.gameState(game)).toBe('title');
}, { hint: 'Drawing reads the game. It never changes it.' });

// ---------- the whole thing ----------

test('a whole session: start, play, pause, lose, start again', () => {
  const game = gameFile.createGame(createRandom(8));
  const states = [gameFile.gameState(game)];
  input.handleKey(game, 'Enter');
  states.push(gameFile.gameState(game));
  input.handleKey(game, ' '); // a hard drop
  expect(game.score).toBeGreaterThan(0);
  input.handleKey(game, 'p');
  states.push(gameFile.gameState(game));
  input.handleKey(game, 'p');
  // Hard-drop until the stack reaches the top.
  for (let i = 0; i < 60 && !game.over; i++) input.handleKey(game, ' ');
  states.push(gameFile.gameState(game));
  input.handleKey(game, 'Enter');
  states.push(gameFile.gameState(game));
  expect(states).toEqual(['title', 'playing', 'paused', 'over', 'playing']);
  expect({ score: game.score, blocks: count(game.grid) }).toEqual({ score: 0, blocks: 0 });
}, { hint: 'This plays your game from the title to a restart using only the keys. If one state is wrong, the test for that state above will say more.' });
