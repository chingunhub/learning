import { expect } from 'expect';
import { COLS, ROWS } from '../src/config.js';
import * as collision from '../src/collision.js';
import * as gameFile from '../src/game.js';
import * as input from '../src/input.js';

const T = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const I = [
  [0, 0, 0, 0],
  [1, 1, 1, 1],
  [0, 0, 0, 0],
  [0, 0, 0, 0],
];
// A bar standing up in the middle column of its box: the box's left and right columns are empty.
const BAR = [
  [0, 1, 0],
  [0, 1, 0],
  [0, 1, 0],
];
const BLOCK = '#f2a65a';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const piece = (shape, row, col) => ({ type: 'T', shape, color: '#5aa9e6', row, col });
const makeGame = (row = 5, col = 3, grid = emptyGrid()) => ({
  grid,
  piece: piece(T, row, col),
  dropTimer: 0,
  dropInterval: 500,
});
const at = (game) => ({ row: game.piece.row, col: game.piece.col });

// ---------- collides ----------

test('the floor follows the grid, even in a six-row well', () => {
  const grid = emptyGrid().slice(0, 6);
  expect(collision.collides(grid, piece(T, 4, 3))).toBe(false);
  expect(collision.collides(grid, piece(T, 5, 3))).toBe(true);
}, { hint: 'How many rows are in the grid you were given? Check the floor before looking up a cell.' });

test('a piece in open space does not collide', () => {
  expect(collision.collides(emptyGrid(), piece(T, 5, 3))).toBe(false);
}, { hint: 'When none of the piece\'s cells is a problem, collides returns false: the value false, not nothing.' });

test('a piece past the left wall collides', () => {
  const grid = emptyGrid();
  expect(collision.collides(grid, piece(T, 5, 0))).toBe(false);
  expect(collision.collides(grid, piece(T, 5, -1))).toBe(true);
}, { hint: 'At col 0 the T touches the wall and still fits. At col -1 one of its cells has a column below 0.' });

test('a piece past the right wall collides', () => {
  const grid = emptyGrid();
  expect(collision.collides(grid, piece(T, 5, COLS - 3))).toBe(false);
  expect(collision.collides(grid, piece(T, 5, COLS - 2))).toBe(true);
}, { hint: 'The last column is COLS - 1. A cell whose column is COLS is already outside: compare with >=.' });

test('a piece below the floor collides, and does not crash', () => {
  const grid = emptyGrid();
  expect(collision.collides(grid, piece(T, ROWS - 1, 3))).toBe(true);
  expect(collision.collides(grid, piece(T, ROWS + 4, 3))).toBe(true);
}, { hint: 'A cell whose row is ROWS or more is below the floor. Check that before reading grid[row][col]: there is no such row to read.' });

test('a piece rests on the floor: only its blocks count, not its box', () => {
  const grid = emptyGrid();
  expect(collision.collides(grid, piece(T, ROWS - 2, 3))).toBe(false);
  expect(collision.collides(grid, piece(I, ROWS - 2, 3))).toBe(false);
}, { hint: 'The T\'s box has an empty bottom row, so the box may poke out below the floor. Test the cells from pieceCells, not the corners of the box.' });

test('the empty sides of a box may be inside a wall', () => {
  const grid = emptyGrid();
  expect(collision.collides(grid, piece(BAR, 5, -1))).toBe(false);
  expect(collision.collides(grid, piece(BAR, 5, COLS - 2))).toBe(false);
  expect(collision.collides(grid, piece(BAR, 5, -2))).toBe(true);
  expect(collision.collides(grid, piece(BAR, 5, COLS - 1))).toBe(true);
}, { hint: 'This piece is one column of blocks in the middle of a 3-wide box. Its box can overlap a wall as long as its blocks do not.' });

test('a piece on a filled cell collides', () => {
  const grid = emptyGrid();
  grid[10][4] = BLOCK;
  expect(collision.collides(grid, piece(T, 9, 3))).toBe(true);
  expect(collision.collides(grid, piece(T, 10, 3))).toBe(true);
  expect(collision.collides(grid, piece(T, 8, 3))).toBe(false);
}, { hint: 'A cell of the grid that holds anything but null is filled. If any cell of the piece is on one, the answer is true.' });

test('one bad cell is enough, whichever cell it is', () => {
  for (const col of [3, 4, 5]) {
    const grid = emptyGrid();
    grid[10][col] = BLOCK;
    expect({ col, hit: collision.collides(grid, piece(T, 9, 3)) }).toEqual({ col, hit: true });
  }
}, { hint: 'Every cell of the piece has to be checked. Returning false after the first good cell stops too early: false is only known after the whole loop.' });

test('the empty parts of a box may overlap a block', () => {
  const grid = emptyGrid();
  grid[9][3] = BLOCK; // under the T's empty top-left corner
  grid[11][4] = BLOCK; // under the T's empty bottom row
  expect(collision.collides(grid, piece(T, 9, 3))).toBe(false);
}, { hint: 'shape[0][0] of the T is 0. A block of the well there does not touch the piece.' });

test('above the top is open sky', () => {
  const grid = emptyGrid();
  expect(collision.collides(grid, piece(I, -1, 3))).toBe(false);
  expect(collision.collides(grid, piece(T, -1, 3))).toBe(false);
  expect(collision.collides(grid, piece(BAR, -2, 3))).toBe(false);
}, { hint: 'A cell with a row below 0 is not a collision, and grid[-1] does not exist. Skip the grid check for that cell.' });

test('the walls go all the way up', () => {
  const grid = emptyGrid();
  expect(collision.collides(grid, piece(BAR, -3, -2))).toBe(true);
  expect(collision.collides(grid, piece(BAR, -3, COLS - 1))).toBe(true);
}, { hint: 'A cell above the top still has to be between the walls. Check the columns before you skip a cell for being above the well.' });

test('a piece part above the top still collides with blocks below it', () => {
  const grid = emptyGrid();
  grid[0][4] = BLOCK;
  expect(collision.collides(grid, piece(BAR, -2, 3))).toBe(true);
}, { hint: 'Skip only the cell that is above the top, and carry on with the piece\'s other cells.' });

test('collides only looks', () => {
  const grid = emptyGrid();
  grid[10][4] = BLOCK;
  const before = JSON.stringify(grid);
  const p = piece(T, 9, 3);
  collision.collides(grid, p);
  expect(JSON.stringify(grid)).toBe(before);
  expect(p).toEqual(piece(T, 9, 3));
}, { hint: 'collides answers a question. It must not change the grid or the piece it was given.' });

// ---------- tryMove ----------

test('tryMove moves the piece left, right and down', () => {
  const game = makeGame(5, 3);
  gameFile.tryMove(game, 0, -1);
  expect(at(game)).toEqual({ row: 5, col: 2 });
  gameFile.tryMove(game, 0, 1);
  gameFile.tryMove(game, 0, 1);
  expect(at(game)).toEqual({ row: 5, col: 4 });
  gameFile.tryMove(game, 1, 0);
  expect(at(game)).toEqual({ row: 6, col: 4 });
}, { hint: 'Add tryMove(game, dRow, dCol) to src/game.js and export it. The moved piece is at row + dRow, col + dCol, and game.piece has to end up there.' });

test('tryMove returns true when the piece moved', () => {
  const game = makeGame(5, 3);
  expect(gameFile.tryMove(game, 1, 0)).toBe(true);
  expect(gameFile.tryMove(game, 0, 1)).toBe(true);
}, { hint: 'After a move that fits, return true.' });

test('a move into a wall does nothing and returns false', () => {
  const left = makeGame(5, 0);
  expect(gameFile.tryMove(left, 0, -1)).toBe(false);
  expect(at(left)).toEqual({ row: 5, col: 0 });
  const right = makeGame(5, COLS - 3);
  expect(gameFile.tryMove(right, 0, 1)).toBe(false);
  expect(at(right)).toEqual({ row: 5, col: COLS - 3 });
}, { hint: 'Ask collides about the moved piece. If it collides, game.piece keeps its old row and col, and tryMove returns false.' });

test('a move into the floor does nothing and returns false', () => {
  const game = makeGame(ROWS - 2, 3);
  expect(gameFile.tryMove(game, 1, 0)).toBe(false);
  expect(at(game)).toEqual({ row: ROWS - 2, col: 3 });
}, { hint: 'The T at row ROWS - 2 is resting on the floor. One row lower collides, so nothing changes.' });

test('a move into a block does nothing and returns false', () => {
  const grid = emptyGrid();
  grid[6][6] = BLOCK; // right beside the T's right arm
  grid[7][4] = BLOCK; // right under its middle
  const game = makeGame(5, 3, grid);
  expect(gameFile.tryMove(game, 0, 1)).toBe(false);
  expect(gameFile.tryMove(game, 1, 0)).toBe(false);
  expect(at(game)).toEqual({ row: 5, col: 3 });
  expect(gameFile.tryMove(game, 0, -1)).toBe(true);
}, { hint: 'tryMove has to pass game.grid to collides, so that blocks in the well stop the piece as well as the walls do.' });

test('a moved piece is still the same piece', () => {
  const game = makeGame(5, 3);
  gameFile.tryMove(game, 1, 0);
  expect(game.piece.type).toBe('T');
  expect(game.piece.color).toBe('#5aa9e6');
  expect(game.piece.shape).toEqual(T);
}, { hint: 'The moved piece needs every field of the old one. { ...game.piece, row: …, col: … } copies them all and replaces two.' });

test('tryMove leaves the grid alone', () => {
  const game = makeGame(5, 3);
  gameFile.tryMove(game, 1, 0);
  gameFile.tryMove(game, 0, -1);
  expect(game.grid).toEqual(emptyGrid());
}, { hint: 'Moving changes the piece. Nothing is written into the grid until a piece locks, and that is the next drill.' });

// ---------- update ----------

test('gravity still works in open space, with the same timer', () => {
  const game = makeGame(0, 3);
  gameFile.update(game, 300);
  expect(game.piece.row).toBe(0);
  gameFile.update(game, 1400);
  expect(game.piece.row).toBe(3);
  expect(game.dropTimer).toBe(200);
}, { hint: 'The drop timer from the last drill stays as it was: save up dt, pay one interval per drop, keep the change. Only the line that moves the piece changes.' });

test('gravity stops at the floor', () => {
  const game = makeGame(ROWS - 5, 3);
  for (let i = 0; i < 40; i++) gameFile.update(game, 250);
  expect(at(game)).toEqual({ row: ROWS - 2, col: 3 });
}, { hint: 'update should not change the piece\'s row itself any more. It asks tryMove for one row down, and tryMove says no at the floor.' });

test('gravity stops on top of a block', () => {
  const grid = emptyGrid();
  grid[9][4] = BLOCK;
  const game = makeGame(0, 3, grid);
  for (let i = 0; i < 40; i++) gameFile.update(game, 250);
  expect(game.piece.row).toBe(7);
}, { hint: 'The block is at row 9, so the T\'s row of three blocks comes to rest in row 8, and the piece\'s row is 7.' });

test('a long frame does not carry the piece through a block', () => {
  const grid = emptyGrid();
  grid[5][4] = BLOCK; // one thin block, with empty rows underneath it
  const game = makeGame(0, 3, grid);
  gameFile.update(game, 4000); // worth 8 drops
  expect(game.piece.row).toBe(3);
}, { hint: 'Eight drops are eight separate tries of one row each. Jumping eight rows and checking only the last position lands below the block.' });

test('a piece that has landed stays put, frame after frame', () => {
  const game = makeGame(ROWS - 2, 3);
  for (let i = 0; i < 20; i++) gameFile.update(game, 100);
  expect(at(game)).toEqual({ row: ROWS - 2, col: 3 });
}, { hint: 'When the drop is refused, nothing else should happen to the piece.' });

// ---------- handleKey ----------

test('the arrow keys move the piece', () => {
  const game = makeGame(5, 3);
  input.handleKey(game, 'ArrowLeft');
  expect(at(game)).toEqual({ row: 5, col: 2 });
  input.handleKey(game, 'ArrowRight');
  input.handleKey(game, 'ArrowRight');
  expect(at(game)).toEqual({ row: 5, col: 4 });
  input.handleKey(game, 'ArrowDown');
  expect(at(game)).toEqual({ row: 6, col: 4 });
}, { hint: 'In src/input.js: \'ArrowLeft\' is one column left, \'ArrowRight\' one column right, \'ArrowDown\' one row down. Each one is a call to tryMove.' });

test('other keys do nothing', () => {
  const game = makeGame(5, 3);
  for (const key of ['ArrowUp', 'a', ' ', 'Enter', 'arrowleft', 'Left']) input.handleKey(game, key);
  expect(at(game)).toEqual({ row: 5, col: 3 });
}, { hint: 'Only the three exact names move the piece. \'arrowleft\' is not \'ArrowLeft\'.' });

test('the keys cannot push the piece through a wall, the floor or a block', () => {
  const left = makeGame(5, 0);
  input.handleKey(left, 'ArrowLeft');
  expect(at(left)).toEqual({ row: 5, col: 0 });

  const floor = makeGame(ROWS - 2, 3);
  input.handleKey(floor, 'ArrowDown');
  expect(at(floor)).toEqual({ row: ROWS - 2, col: 3 });

  const grid = emptyGrid();
  grid[6][6] = BLOCK;
  const blocked = makeGame(5, 3, grid);
  input.handleKey(blocked, 'ArrowRight');
  expect(at(blocked)).toEqual({ row: 5, col: 3 });
}, { hint: 'handleKey should not add to row or col itself. Send every move through tryMove and the walls come for free.' });

test('holding a key walks the piece to the wall and no further', () => {
  const game = makeGame(5, 3);
  for (let i = 0; i < 30; i++) input.handleKey(game, 'ArrowRight');
  expect(at(game)).toEqual({ row: 5, col: COLS - 3 });
  for (let i = 0; i < 30; i++) input.handleKey(game, 'ArrowLeft');
  expect(at(game)).toEqual({ row: 5, col: 0 });
}, { hint: 'Thirty presses to the right end at the right wall: for a T that is col COLS - 3.' });
