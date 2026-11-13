import { expect } from 'expect';
import { fakeContext } from '@blockfall/kit';
import { CELL, CLEAR_DELAY, COLS, EMPTY, FLASH, LINE_POINTS, LOCK_DELAY, ROWS, SPIN_POINTS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as gridFile from '../src/grid.js';
import * as input from '../src/input.js';
import { createRandom } from '../src/random.js';
import * as render from '../src/render.js';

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
const WIDTH = COLS * CELL;

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (row, col) => ({ type: 'O', shape: O.map((r) => [...r]), color: GREEN, rotation: 0, row, col });
const count = (grid) => grid.flat().filter((cell) => cell !== null).length;
const lower = (s) => String(s).trim().toLowerCase();
const centre = (col, row) => [col * CELL + CELL / 2, row * CELL + CELL / 2];

function makeGame() {
  const game = gameFile.createGame(createRandom(51));
  gameFile.startGame(game);
  game.grid = emptyGrid();
  game.clearDelay = 250;
  return game;
}
/** The bottom `rows` rows full except for columns 0 and 1, and an O resting in that gap. */
function aboutToClear(rows = 2) {
  const game = makeGame();
  for (let i = 0; i < rows; i++) for (let col = 2; col < COLS; col++) game.grid[B - i][col] = BLOCK;
  game.piece = piece(ROWS - 2, 0);
  return game;
}
function run(game, ms) {
  for (let t = 0; t < ms; t += 10) gameFile.update(game, 10);
}

// ---------- fullRows ----------

test('fullRows returns an empty list when no row is full', () => {
  const grid = emptyGrid();
  grid[B].fill(BLOCK);
  grid[B][6] = null;
  expect(gridFile.fullRows(grid)).toEqual([]);
  expect(gridFile.fullRows(emptyGrid())).toEqual([]);
}, { hint: 'Add fullRows(grid) to src/grid.js and export it. Start with an empty array, and return it if no row turns out to be full.' });

test('fullRows lists the indexes of the full rows, from the top down', () => {
  const grid = emptyGrid();
  grid[B].fill(BLOCK);
  grid[B - 1].fill(BLOCK);
  grid[B - 1][3] = null;
  grid[B - 2].fill(BLOCK);
  grid[5].fill(BLOCK);
  expect(gridFile.fullRows(grid)).toEqual([5, B - 2, B]);
}, { hint: 'Walk the rows from the top. When a row has no null in it, push its index onto the list: the index, not the row.' });

test('fullRows only looks', () => {
  const grid = emptyGrid();
  grid[B].fill(BLOCK);
  const before = JSON.stringify(grid);
  gridFile.fullRows(grid);
  expect(JSON.stringify(grid)).toBe(before);
  expect(grid.length).toBe(ROWS);
}, { hint: 'Nothing is removed here. Removing is still clearRows\' job, later.' });

// ---------- createGame and gameState ----------

test('a new game has no beat in progress', () => {
  const game = gameFile.createGame(createRandom(1));
  expect({ clearing: game.clearing, clearDelay: game.clearDelay }).toEqual({ clearing: null, clearDelay: CLEAR_DELAY });
}, { hint: 'Add clearing: null and clearDelay: CLEAR_DELAY to the object createGame returns.' });

test('gameState names the clearing state, after the others', () => {
  const game = makeGame();
  game.clearing = { rows: [B], timer: 0, spin: false };
  expect(gameFile.gameState(game)).toBe('clearing');
  game.paused = true;
  expect(gameFile.gameState(game)).toBe('paused');
  game.over = true;
  expect(gameFile.gameState(game)).toBe('over');
  const fresh = makeGame();
  expect(gameFile.gameState(fresh)).toBe('playing');
}, { hint: 'In gameState, after the paused check and before returning \'playing\': if game.clearing is not null, return \'clearing\'.' });

// ---------- landPiece ----------

test('a landing that fills rows starts the beat and stops there', () => {
  const game = aboutToClear(2);
  const next = game.queue[0];
  gameFile.landPiece(game);
  expect(game.clearing).toEqual({ rows: [B - 1, B], timer: 0, spin: false });
  // The rows are still there, and nothing has been scored or dealt.
  expect(count(game.grid)).toBe(2 * COLS);
  expect({ lines: game.lines, score: game.score, combo: game.combo }).toEqual({ lines: 0, score: 0, combo: 0 });
  expect(game.queue[0]).toBe(next);
}, { hint: 'After lockPiece, ask fullRows(game.grid). If the list is not empty: game.clearing = { rows, timer: 0, spin }, and return. Do not call clearRows yet.' });

test('a landing that fills nothing finishes at once, as before', () => {
  const game = makeGame();
  const next = game.queue[0];
  game.piece = piece(ROWS - 2, 4);
  gameFile.landPiece(game);
  expect(game.clearing).toBe(null);
  expect(count(game.grid)).toBe(4);
  expect(game.piece.type).toBe(next);
  expect(game.piece.row).toBe(0);
  expect(game.canHold).toBe(true);
}, { hint: 'When fullRows gives an empty list, run the second half straight away: the next piece comes into play in the same call.' });

// ---------- update ----------

test('nothing but the timer moves during the beat', () => {
  const game = aboutToClear(2);
  gameFile.landPiece(game);
  run(game, 240);
  expect(game.clearing.timer).toBe(240);
  expect(count(game.grid)).toBe(2 * COLS);
  expect({ lines: game.lines, score: game.score }).toEqual({ lines: 0, score: 0 });
}, { hint: 'In update, when the state is \'clearing\': add dt to game.clearing.timer, and return. The rows stay until the timer reaches game.clearDelay.' });

test('when the beat is over, the rows go and the landing is finished', () => {
  const game = aboutToClear(2);
  const next = game.queue[0];
  gameFile.landPiece(game);
  run(game, 250);
  expect(game.clearing).toBe(null);
  expect(count(game.grid)).toBe(0);
  expect({ lines: game.lines, score: game.score, combo: game.combo }).toEqual({ lines: 2, score: LINE_POINTS[2], combo: 1 });
  expect(game.piece.type).toBe(next);
  expect(gameFile.gameState(game)).toBe('playing');
}, { hint: 'When game.clearing.timer >= game.clearDelay: set game.clearing = null and run the second half: clearRows, lines, score, combo, level, and the next piece.' });

test('update reads the length of the beat from the game', () => {
  const game = aboutToClear(1);
  game.clearDelay = 60;
  gameFile.landPiece(game);
  run(game, 50);
  expect(game.lines).toBe(0);
  run(game, 10);
  expect(game.lines).toBe(1);
}, { hint: 'Compare the timer with game.clearDelay, not the constant CLEAR_DELAY.' });

test('the new piece does not fall during the frame that ends the beat', () => {
  const game = aboutToClear(1);
  game.dropInterval = 10;
  gameFile.landPiece(game);
  run(game, 250);
  expect(game.piece.row).toBe(0);
  expect(game.dropTimer).toBe(0);
}, { hint: 'The clearing branch of update ends with return. Gravity for the new piece starts on the next update.' });

test('a held direction does not move anything during the beat', () => {
  const game = aboutToClear(2);
  input.handleKey(game, 'ArrowRight'); // the O is boxed in: it can't move, and right is now held
  gameFile.landPiece(game);
  const before = JSON.stringify(game.grid);
  run(game, 240);
  expect(JSON.stringify(game.grid)).toBe(before);
  expect(game.piece.col).toBe(0);
}, { hint: 'The clearing branch comes before the key repeat in update, and returns before reaching it.' });

test('the keys do nothing during the beat', () => {
  const game = aboutToClear(2);
  gameFile.landPiece(game);
  const before = JSON.stringify({ grid: game.grid, piece: game.piece, hold: game.hold, score: game.score });
  for (const key of ['ArrowLeft', 'ArrowDown', 'x', 'z', 'c', ' ']) input.handleKey(game, key);
  expect(JSON.stringify({ grid: game.grid, piece: game.piece, hold: game.hold, score: game.score })).toBe(before);
  expect(gameFile.gameState(game)).toBe('clearing');
}, { hint: 'The gate in handleKey lets the playing keys through only when gameState is \'playing\'. If gameState returns \'clearing\' here, nothing else is needed.' });

test('a spin is remembered across the beat', () => {
  const game = makeGame();
  for (let col = 0; col < COLS; col++) {
    if (col !== 4) game.grid[B][col] = BLOCK;
    if (col < 3 || col > 5) game.grid[B - 1][col] = BLOCK;
  }
  game.grid[B - 2][5] = BLOCK; // the overhang
  game.piece = { type: 'T', shape: T_DOWN.map((r) => [...r]), color: '#5aa9e6', rotation: 2, row: B - 2, col: 3 };
  game.lastTurn = true;
  gameFile.landPiece(game);
  expect(game.clearing.spin).toBe(true);
  expect(game.spins).toBe(0);
  run(game, 250);
  expect(game.spins).toBe(1);
  expect(game.score).toBe(LINE_POINTS[2] + SPIN_POINTS[2]);
}, { hint: 'The spin is decided before the lock and paid after the clear. Store it in game.clearing, and read it out again before you set game.clearing to null.' });

test('the whole thing through update: lock, beat, clear', () => {
  const game = aboutToClear(2);
  run(game, LOCK_DELAY); // the O was resting: it locks
  expect(gameFile.gameState(game)).toBe('clearing');
  expect(count(game.grid)).toBe(2 * COLS);
  run(game, 250);
  expect(gameFile.gameState(game)).toBe('playing');
  expect(game.lines).toBe(2);
  expect(count(game.grid)).toBe(0);
}, { hint: 'The lock timer calls landPiece, which starts the beat. The following updates run the beat\'s timer and then finish the landing.' });

test('a hard drop starts the beat too', () => {
  const game = aboutToClear(2);
  game.piece = piece(3, 0);
  input.handleKey(game, ' ');
  expect(gameFile.gameState(game)).toBe('clearing');
  run(game, 250);
  expect(game.lines).toBe(2);
  expect(game.score).toBeGreaterThan(LINE_POINTS[2]); // the clear, and the drop points
}, { hint: 'hardDrop calls landPiece, so it reaches the beat by the same road.' });

test('a pause still freezes everything, and the beat is not lost', () => {
  const game = aboutToClear(1);
  gameFile.landPiece(game);
  run(game, 100);
  game.paused = true;
  run(game, 1000);
  expect(game.clearing.timer).toBe(100);
  game.paused = false;
  run(game, 150);
  expect(game.lines).toBe(1);
}, { hint: 'gameState checks paused before clearing, and update does nothing while paused.' });

// ---------- drawOverlay ----------

test('drawOverlay draws nothing during the beat', () => {
  const game = aboutToClear(2);
  gameFile.landPiece(game);
  const ctx = fakeContext();
  render.drawOverlay(ctx, game);
  expect(ctx.texts).toEqual([]);
  expect(ctx.colorAt(...centre(4, 4))).toBe(null);
}, { hint: 'Draw the overlay only for states that have a message: const message = MESSAGES[gameState(game)]; if there is none, return.' });

test('drawOverlay still draws for the title, a pause and the end', () => {
  for (const change of [{ started: false }, { paused: true }, { over: true }]) {
    const game = Object.assign(makeGame(), change);
    const ctx = fakeContext();
    render.drawOverlay(ctx, game);
    expect(ctx.texts.length).toBe(1);
  }
}, { hint: 'The three states with a message keep their veil and their text.' });

// ---------- drawClearing ----------

test('drawClearing draws nothing when there is no beat', () => {
  const game = makeGame();
  const ctx = fakeContext();
  render.drawClearing(ctx, game);
  expect(ctx.count('fillRect')).toBe(0);
  expect(ctx.colorAt(...centre(4, B))).toBe(null);
}, { hint: 'Add drawClearing(ctx, game) to src/render.js and export it. If game.clearing is null, return before drawing anything.' });

test('drawClearing flashes every full row, across the whole well', () => {
  const game = aboutToClear(2);
  gameFile.landPiece(game);
  const ctx = fakeContext();
  render.drawGrid(ctx, game.grid);
  render.drawClearing(ctx, game);
  for (const row of [B - 1, B]) {
    for (const col of [0, 4, COLS - 1]) expect(ctx.colorAt(...centre(col, row))).toBe(lower(FLASH));
    // The very edges, where a cell leaves a gap: the flash is one bar, not ten cells.
    expect(ctx.colorAt(0.5, row * CELL + 0.5)).toBe(lower(FLASH));
    expect(ctx.colorAt(WIDTH - 0.5, row * CELL + CELL - 0.5)).toBe(lower(FLASH));
  }
}, { hint: 'For each row in game.clearing.rows: ctx.fillStyle = FLASH, then one fillRect(0, row * CELL, COLS * CELL, CELL). It is a single bar across the well, edge to edge, so drawCell (which leaves gaps) is not the tool here.' });

test('drawClearing leaves the other rows alone', () => {
  const game = aboutToClear(2);
  gameFile.landPiece(game);
  const ctx = fakeContext();
  render.drawGrid(ctx, game.grid);
  render.drawClearing(ctx, game);
  expect(ctx.colorAt(...centre(4, B - 2))).toBe(EMPTY);
  expect(ctx.colorAt(...centre(4, 0))).toBe(EMPTY);
}, { hint: 'Only the rows listed in game.clearing.rows are painted.' });

test('the flash fades as the beat goes on', () => {
  const game = aboutToClear(1);
  gameFile.landPiece(game);
  const alphaNow = () => {
    const ctx = fakeContext();
    render.drawClearing(ctx, game);
    return ctx.alphaAt(...centre(4, B));
  };
  expect(alphaNow()).toBe(1);
  run(game, 100);
  expect(alphaNow()).toBeCloseTo(0.6, 5);
  run(game, 100);
  expect(alphaNow()).toBeCloseTo(0.2, 5);
}, { hint: 'Before painting: ctx.globalAlpha = 1 - game.clearing.timer / game.clearDelay.' });

test('drawClearing puts globalAlpha back to 1', () => {
  const game = aboutToClear(1);
  gameFile.landPiece(game);
  run(game, 100);
  const ctx = fakeContext();
  render.drawClearing(ctx, game);
  expect(ctx.globalAlpha).toBe(1);
}, { hint: 'After the rows are painted, set ctx.globalAlpha = 1, as drawGhost does.' });

test('drawClearing changes nothing in the game', () => {
  const game = aboutToClear(2);
  gameFile.landPiece(game);
  const before = JSON.stringify({ clearing: game.clearing, grid: game.grid });
  render.drawClearing(fakeContext(), game);
  expect(JSON.stringify({ clearing: game.clearing, grid: game.grid })).toBe(before);
}, { hint: 'Drawing reads the game. The timer belongs to update.' });
