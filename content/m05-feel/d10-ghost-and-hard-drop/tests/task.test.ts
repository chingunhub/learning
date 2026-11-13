import { expect } from 'expect';
import { fakeContext } from '@blockfall/kit';
import * as collision from '../src/collision.js';
import { CELL, COLS, EMPTY, GHOST_ALPHA, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';
import * as pieces from '../src/pieces.js';
import { createRandom } from '../src/random.js';
import * as render from '../src/render.js';

const T = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const I_UP = [
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
  [0, 0, 1, 0],
];
const BLUE = '#5aa9e6';
const BLOCK = '#f2a65a';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (shape, row, col, color = BLUE) => ({ type: 'T', shape: shape.map((r) => [...r]), color, rotation: 0, row, col });
const centre = (col, row) => [col * CELL + CELL / 2, row * CELL + CELL / 2];
const count = (grid) => grid.flat().filter((cell) => cell !== null).length;

function makeGame(p, grid = emptyGrid()) {
  const game = gameFile.createGame(createRandom(3));
  game.grid = grid;
  game.piece = p;
  return game;
}

// ---------- dropDistance ----------

test('dropDistance counts the rows to the floor', () => {
  const grid = emptyGrid();
  expect(collision.dropDistance(grid, piece(T, 0, 3))).toBe(ROWS - 2);
  expect(collision.dropDistance(grid, piece(T, 10, 3))).toBe(ROWS - 12);
  expect(collision.dropDistance(grid, piece(I_UP, 0, 0))).toBe(ROWS - 4);
}, { hint: 'Add dropDistance(grid, piece) to src/collision.js and export it. Count how many times the piece could move one more row down without colliding. A T at row 0 has blocks in rows 0 and 1, and can fall until they are in the last two rows.' });

test('a resting piece has a drop distance of 0', () => {
  const grid = emptyGrid();
  expect(collision.dropDistance(grid, piece(T, ROWS - 2, 3))).toBe(0);
  grid[12][4] = BLOCK;
  expect(collision.dropDistance(grid, piece(T, 10, 3))).toBe(0);
}, { hint: 'If one row lower already collides, nothing was counted, and the answer is the number 0.' });

test('dropDistance stops at the first block in the way', () => {
  const grid = emptyGrid();
  grid[9][5] = BLOCK; // under the T's right arm
  expect(collision.dropDistance(grid, piece(T, 0, 3))).toBe(7);
  grid[9][5] = null;
  grid[9][3] = BLOCK; // under its left arm
  expect(collision.dropDistance(grid, piece(T, 0, 3))).toBe(7);
}, { hint: 'Ask collides about the whole piece at each lower row, so any one of its blocks can stop it. With a block at row 9, the T\'s row of three stops in row 8.' });

test('dropDistance does not jump over a thin block', () => {
  const grid = emptyGrid();
  grid[6][4] = BLOCK; // one block, with empty rows beneath it
  expect(collision.dropDistance(grid, piece(T, 0, 3))).toBe(4);
}, { hint: 'Count one row at a time and stop at the first row that collides. Looking only at the floor, or searching upwards from the bottom, lands below this block.' });

test('only the piece\'s blocks count, not its box', () => {
  const grid = emptyGrid();
  grid[19][0] = BLOCK; // under the empty left column of this piece's box
  expect(collision.dropDistance(grid, piece(I_UP, 0, 0))).toBe(ROWS - 4);
  grid[19][2] = BLOCK; // under its blocks
  expect(collision.dropDistance(grid, piece(I_UP, 0, 0))).toBe(ROWS - 5);
}, { hint: 'Leave the question of what collides to collides: it already looks only at the blocks.' });

test('dropDistance changes nothing', () => {
  const grid = emptyGrid();
  const p = piece(T, 3, 3);
  collision.dropDistance(grid, p);
  expect(p).toEqual(piece(T, 3, 3));
  expect(count(grid)).toBe(0);
}, { hint: 'Ask about a copy of the piece at a lower row: { ...piece, row: … }. The piece you were given keeps its row.' });

// ---------- drawGhost ----------

test('drawGhost paints the piece\'s colour where it would land', () => {
  const ctx = fakeContext();
  render.drawGhost(ctx, emptyGrid(), piece(T, 2, 3));
  for (const [col, row] of [[4, 18], [3, 19], [4, 19], [5, 19]]) expect(ctx.colorAt(...centre(col, row))).toBe(BLUE);
}, { hint: 'Add drawGhost(ctx, grid, piece) to src/render.js and export it. The ghost is the piece at row + dropDistance(grid, piece): hand a copy at that row to drawPiece.' });

test('the ghost is faint: drawn with GHOST_ALPHA', () => {
  const ctx = fakeContext();
  render.drawGhost(ctx, emptyGrid(), piece(T, 2, 3));
  expect(ctx.alphaAt(...centre(4, 19))).toBe(GHOST_ALPHA);
  expect(ctx.alphaAt(...centre(4, 18))).toBe(GHOST_ALPHA);
}, { hint: 'Set ctx.globalAlpha = GHOST_ALPHA before painting the ghost. GHOST_ALPHA comes from src/config.js.' });

test('drawGhost puts globalAlpha back to 1', () => {
  const ctx = fakeContext();
  render.drawGhost(ctx, emptyGrid(), piece(T, 2, 3));
  expect(ctx.globalAlpha).toBe(1);
  render.drawPiece(ctx, piece(T, 2, 3));
  expect(ctx.alphaAt(...centre(4, 2))).toBe(1);
}, { hint: 'After the ghost is painted, set ctx.globalAlpha = 1. Otherwise the real piece, and the next frame\'s well, are faint too.' });

test('drawGhost paints only the four landing cells', () => {
  const ctx = fakeContext();
  render.drawGrid(ctx, emptyGrid());
  render.drawGhost(ctx, emptyGrid(), piece(T, 2, 3));
  expect(ctx.colorAt(...centre(4, 2))).toBe(EMPTY); // where the piece is now
  expect(ctx.colorAt(...centre(3, 18))).toBe(EMPTY); // the empty corner of its box
  expect(ctx.colorAt(...centre(6, 19))).toBe(EMPTY);
}, { hint: 'The ghost is only the piece\'s own cells at the landing row. It does not paint where the piece is now.' });

test('the ghost lands on the stack, not through it', () => {
  const grid = emptyGrid();
  grid[10][4] = BLOCK;
  const ctx = fakeContext();
  render.drawGhost(ctx, grid, piece(T, 2, 3));
  expect(ctx.colorAt(...centre(4, 8))).toBe(BLUE);
  expect(ctx.colorAt(...centre(3, 9))).toBe(BLUE);
  expect(ctx.colorAt(...centre(4, 19))).toBe(null);
}, { hint: 'Use the grid you were given when you work out the drop distance.' });

test('drawGhost does not move the piece', () => {
  const p = piece(T, 2, 3);
  render.drawGhost(fakeContext(), emptyGrid(), p);
  expect(p).toEqual(piece(T, 2, 3));
}, { hint: 'Draw a copy at the landing row. Changing piece.row would send the real piece to the bottom every frame.' });

// ---------- hardDrop ----------

test('hardDrop locks the piece where it would land', () => {
  const game = makeGame(piece(T, 2, 3));
  gameFile.hardDrop(game);
  expect([game.grid[18][4], game.grid[19][3], game.grid[19][4], game.grid[19][5]]).toEqual([BLUE, BLUE, BLUE, BLUE]);
  expect(count(game.grid)).toBe(4);
}, { hint: 'Add hardDrop(game) to src/game.js and export it. Move the piece down by dropDistance(game.grid, game.piece), then call landPiece(game).' });

test('hardDrop lands on the stack', () => {
  const grid = emptyGrid();
  grid[10][4] = BLOCK;
  const game = makeGame(piece(T, 2, 3), grid);
  gameFile.hardDrop(game);
  expect(game.grid[8][4]).toBe(BLUE);
  expect(game.grid[9][3]).toBe(BLUE);
  expect(count(game.grid)).toBe(5);
}, { hint: 'The distance comes from dropDistance with the game\'s own grid.' });

test('hardDrop brings the next piece into play straight away', () => {
  const game = makeGame(piece(T, 2, 3));
  const next = game.queue[0];
  gameFile.hardDrop(game);
  expect(game.piece.type).toBe(next);
  expect(game.piece.row).toBe(0);
  expect(game.canHold).toBe(true);
}, { hint: 'A hard drop does not wait for gravity. landPiece does the locking, clearing and spawning, as after any landing.' });

test('hardDrop clears rows and counts them', () => {
  const grid = emptyGrid();
  for (let col = 0; col < COLS; col++) if (col < 3 || col > 5) grid[19][col] = BLOCK;
  const game = makeGame(piece(T, 2, 3), grid);
  gameFile.hardDrop(game);
  expect(game.lines).toBe(1);
  expect(count(game.grid)).toBe(1);
}, { hint: 'Nothing special is needed if hardDrop ends with landPiece.' });

test('hardDrop gives the new piece a whole interval', () => {
  const game = makeGame(piece(T, 2, 3));
  game.dropTimer = 480;
  gameFile.hardDrop(game);
  expect(game.dropTimer).toBe(0);
}, { hint: 'After the landing, set game.dropTimer = 0. The time saved up belonged to the piece that has just locked.' });

test('hardDrop on a resting piece locks it where it is', () => {
  const game = makeGame(piece(T, ROWS - 2, 3));
  gameFile.hardDrop(game);
  expect(game.grid[19][4]).toBe(BLUE);
  expect(count(game.grid)).toBe(4);
}, { hint: 'A drop distance of 0 is fine: the piece moves nowhere and still lands.' });

test('hardDrop does nothing once the game is over', () => {
  const game = makeGame(piece(T, 2, 3));
  game.over = true;
  gameFile.hardDrop(game);
  expect(count(game.grid)).toBe(0);
  expect(game.piece.row).toBe(2);
}, { hint: 'Check game.over first, and return if it is true.' });

// ---------- the space bar ----------

test('the space bar hard-drops', () => {
  const game = makeGame(piece(T, 2, 3));
  input.handleKey(game, ' ');
  expect(game.grid[19][4]).toBe(BLUE);
  expect(game.piece.row).toBe(0);
}, { hint: 'In src/input.js, the key \' \' (a string holding one space) asks for hardDrop(game).' });

test('the other keys still do what they did', () => {
  const game = makeGame(pieces.createPiece('T'));
  input.handleKey(game, 'ArrowDown');
  input.handleKey(game, 'ArrowLeft');
  input.handleKey(game, 'x');
  for (const key of ['Space', 'Spacebar', 'a']) input.handleKey(game, key);
  expect(count(game.grid)).toBe(0);
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: 1, col: 2 });
  input.handleKey(game, 'c');
  expect(game.hold).toBe('T');
}, { hint: 'Add the new key beside the old ones. The name is one space character, not the word Space.' });
