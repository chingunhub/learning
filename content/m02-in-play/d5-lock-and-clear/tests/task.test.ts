import { expect } from 'expect';
import { COLS, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import * as gridFile from '../src/grid.js';
import * as input from '../src/input.js';

const T = [
  [0, 1, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const DOT = [[1]];
const BLUE = '#5aa9e6';
const A = '#f2a65a';
const B = '#7bd389';
const C = '#f06c9b';

const emptyGrid = () => Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
const fullRow = (color = A) => new Array(COLS).fill(color);
/** A row with blocks only in the given columns. */
const rowWith = (cols, color = B) => {
  const row = new Array(COLS).fill(null);
  for (const col of cols) row[col] = color;
  return row;
};
const piece = (shape, row, col, color = BLUE) => ({ type: 'T', shape, color, row, col });
const makeGame = (p, grid = emptyGrid()) => ({
  grid,
  piece: p,
  dropTimer: 0,
  dropInterval: 500,
  lines: 0,
  over: false,
});
/** Where the blocks are, as text: one string per row, '#' for a block. Easier to read when a test fails. */
const picture = (grid) => grid.map((row) => row.map((cell) => (cell === null ? '.' : '#')).join(''));
const count = (grid) => grid.flat().filter((cell) => cell !== null).length;

// ---------- lockPiece ----------

test('lockPiece writes the piece\'s colour into the cells it covers', () => {
  const grid = emptyGrid();
  gridFile.lockPiece(grid, piece(T, 10, 3));
  expect([grid[10][4], grid[11][3], grid[11][4], grid[11][5]]).toEqual([BLUE, BLUE, BLUE, BLUE]);
}, { hint: 'Add lockPiece(grid, piece) to src/grid.js and export it. For each cell from pieceCells(piece): grid[row][col] = piece.color.' });

test('lockPiece writes only those cells', () => {
  const grid = emptyGrid();
  grid[12][4] = A;
  gridFile.lockPiece(grid, piece(T, 10, 3));
  expect(count(grid)).toBe(5);
  expect(grid[10][3]).toBe(null); // the T's empty corner
  expect(grid[12][4]).toBe(A);
}, { hint: 'Only the piece\'s blocks are written: the 1s of its matrix. The empty parts of its box stay null, and blocks already in the well are left alone.' });

test('lockPiece uses the piece\'s own colour and position', () => {
  const grid = emptyGrid();
  gridFile.lockPiece(grid, piece(DOT, 19, 9, C));
  gridFile.lockPiece(grid, piece(DOT, 0, 0, A));
  expect([grid[19][9], grid[0][0]]).toEqual([C, A]);
  expect(count(grid)).toBe(2);
}, { hint: 'The colour comes from piece.color, and the cells from the piece\'s row and col. Nothing here should be a fixed value.' });

test('lockPiece skips a cell above the top, and writes the rest', () => {
  const grid = emptyGrid();
  gridFile.lockPiece(grid, piece(T, -1, 3));
  expect([grid[0][3], grid[0][4], grid[0][5]]).toEqual([BLUE, BLUE, BLUE]);
  expect(count(grid)).toBe(3);
  expect(grid.length).toBe(ROWS);
}, { hint: 'This T has one block at row -1. There is no grid[-1] to write to: skip that cell and carry on with the others.' });

test('lockPiece leaves the piece as it was', () => {
  const p = piece(T, 10, 3);
  gridFile.lockPiece(emptyGrid(), p);
  expect(p).toEqual(piece(T, 10, 3));
}, { hint: 'Locking changes the grid. The piece object is only read.' });

// ---------- clearRows ----------

test('clearRows returns 0 and changes nothing when no row is full', () => {
  const grid = emptyGrid();
  grid[19] = rowWith([0, 1, 2, 3, 4, 5, 6, 7, 8]); // one hole
  grid[18] = rowWith([4]);
  const before = picture(grid);
  expect(gridFile.clearRows(grid)).toBe(0);
  expect(picture(grid)).toEqual(before);
}, { hint: 'Add clearRows(grid) to src/grid.js and export it. A row with even one null in it is not full. With nothing to clear, the answer is the number 0.' });

test('clearRows removes a full row, and the rows above it move down', () => {
  const grid = emptyGrid();
  grid[19] = fullRow();
  grid[18] = rowWith([0, 1]);
  grid[17] = rowWith([5]);
  expect(gridFile.clearRows(grid)).toBe(1);
  const after = emptyGrid();
  after[19] = rowWith([0, 1]);
  after[18] = rowWith([5]);
  expect(picture(grid)).toEqual(picture(after));
}, { hint: 'Take the full row out of the grid with splice, and add a new empty row at the front with unshift. The rows above then sit one index lower by themselves. Change the grid you were given: don\'t build a new one.' });

test('the grid keeps its size after a clear', () => {
  const grid = emptyGrid();
  grid[19] = fullRow();
  grid[10] = fullRow();
  gridFile.clearRows(grid);
  expect(grid.length).toBe(ROWS);
  expect(grid.every((row) => Array.isArray(row) && row.length === COLS)).toBe(true);
}, { hint: 'One new row of COLS nulls goes on top for every row taken out, so there are always ROWS rows.' });

test('rows below a cleared row do not move', () => {
  const grid = emptyGrid();
  grid[19] = rowWith([0]);
  grid[18] = rowWith([1]);
  grid[17] = fullRow();
  grid[16] = rowWith([2]);
  expect(gridFile.clearRows(grid)).toBe(1);
  const after = emptyGrid();
  after[19] = rowWith([0]);
  after[18] = rowWith([1]);
  after[17] = rowWith([2]);
  expect(picture(grid)).toEqual(picture(after));
}, { hint: 'Only the rows above the cleared one slide down. Remove the row at its own index, not always the bottom row.' });

test('two full rows next to each other are both cleared', () => {
  const grid = emptyGrid();
  grid[19] = fullRow();
  grid[18] = fullRow();
  grid[17] = rowWith([3, 4]);
  expect(gridFile.clearRows(grid)).toBe(2);
  const after = emptyGrid();
  after[19] = rowWith([3, 4]);
  expect(picture(grid)).toEqual(picture(after));
}, { hint: 'After a row is removed, the rows above it slide down one index. If your loop walks upwards, it steps past the row that just slid into place. Which direction is safe?' });

test('full rows with other rows between them are all cleared', () => {
  const grid = emptyGrid();
  grid[19] = fullRow();
  grid[18] = rowWith([0, 1, 2]);
  grid[17] = fullRow();
  grid[16] = rowWith([9]);
  grid[15] = fullRow();
  expect(gridFile.clearRows(grid)).toBe(3);
  const after = emptyGrid();
  after[19] = rowWith([0, 1, 2]);
  after[18] = rowWith([9]);
  expect(picture(grid)).toEqual(picture(after));
}, { hint: 'Every row has to be checked, not only the bottom one. The rows that are left keep their order.' });

test('four rows at once', () => {
  const grid = emptyGrid();
  for (const row of [16, 17, 18, 19]) grid[row] = fullRow();
  grid[15] = rowWith([7]);
  expect(gridFile.clearRows(grid)).toBe(4);
  const after = emptyGrid();
  after[19] = rowWith([7]);
  expect(picture(grid)).toEqual(picture(after));
}, { hint: 'Count one for each row removed, and return the count after the loop.' });

test('the colours move with their rows', () => {
  const grid = emptyGrid();
  grid[19] = fullRow(A);
  grid[18] = rowWith([2], C);
  gridFile.clearRows(grid);
  expect(grid[19][2]).toBe(C);
}, { hint: 'A row is moved whole, as the array it is. Nothing inside a row that stays should change.' });

test('the new rows on top are separate arrays', () => {
  const grid = emptyGrid();
  grid[19] = fullRow();
  grid[18] = fullRow();
  grid[17] = fullRow();
  gridFile.clearRows(grid);
  grid[0][0] = A;
  expect([grid[1][0], grid[2][0]]).toEqual([null, null]);
  expect(new Set(grid).size).toBe(ROWS);
}, { hint: 'Make a new array for each row you add: new Array(COLS).fill(null), inside the loop. One array added three times is one row that shows up in three places.' });

// ---------- createGame ----------

test('createGame starts with no lines and the game not over', () => {
  const game = gameFile.createGame();
  expect({ lines: game.lines, over: game.over }).toEqual({ lines: 0, over: false });
}, { hint: 'Add two fields to the object createGame returns: lines: 0 and over: false.' });

// ---------- landPiece ----------

test('landPiece locks the piece into the game\'s grid', () => {
  const game = makeGame(piece(T, 18, 3));
  gameFile.landPiece(game);
  expect([game.grid[18][4], game.grid[19][3], game.grid[19][4], game.grid[19][5]]).toEqual([BLUE, BLUE, BLUE, BLUE]);
  expect(count(game.grid)).toBe(4);
}, { hint: 'Add landPiece(game) to src/game.js and export it. Its first job is lockPiece(game.grid, game.piece).' });

test('landPiece starts a new piece at the top', () => {
  const old = piece(T, 18, 3);
  const game = makeGame(old);
  gameFile.landPiece(game);
  expect(game.piece).not.toBe(old);
  expect(game.piece.row).toBe(0);
  expect('IOTSZJL').toContain(game.piece.type);
  expect(Array.isArray(game.piece.shape)).toBe(true);
  expect(old).toEqual(piece(T, 18, 3));
}, { hint: 'After locking and clearing, game.piece = createPiece(randomType()). randomType comes from src/random.js. The old piece object should not be moved back to the top: make a new one.' });

test('landPiece clears the rows the piece completed, and counts them', () => {
  const grid = emptyGrid();
  grid[19] = rowWith([0, 1, 2, 6, 7, 8, 9]); // a hole three cells wide, at columns 3 to 5
  const game = makeGame(piece(T, 18, 3), grid);
  game.lines = 3;
  gameFile.landPiece(game);
  expect(game.lines).toBe(4);
  const after = emptyGrid();
  after[19] = rowWith([4]); // what is left of the T: its top block, one row lower
  expect(picture(game.grid)).toEqual(picture(after));
}, { hint: 'Lock first, then clear: the row is only full once the piece is in the grid. Add what clearRows returns to game.lines: add to it, don\'t replace it.' });

test('landPiece leaves lines alone when nothing was cleared', () => {
  const game = makeGame(piece(T, 18, 3));
  game.lines = 3;
  gameFile.landPiece(game);
  expect(game.lines).toBe(3);
  expect(game.over).toBe(false);
}, { hint: 'game.lines goes up by exactly the number clearRows returned, which is 0 here. And a new piece with room to start does not end the game.' });

test('the game is over when the new piece has no room', () => {
  const grid = emptyGrid();
  for (let row = 1; row < ROWS; row++) grid[row] = rowWith([0, 1, 2, 3, 4, 5, 6, 7, 8]); // column 9 stays empty
  const game = makeGame(piece(DOT, 0, 0), grid);
  gameFile.landPiece(game);
  expect(game.over).toBe(true);
}, { hint: 'After spawning the new piece, ask collides(game.grid, game.piece). If it collides, set game.over = true.' });

test('a clear can save the game: the check comes after clearing', () => {
  const grid = emptyGrid();
  // Rows 1 to 19 are full except for column 9, and the piece is a bar that fills column 9 from row 1 down.
  for (let row = 1; row < ROWS; row++) grid[row] = rowWith([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const bar = Array.from({ length: ROWS - 1 }, () => [1]);
  const game = makeGame(piece(bar, 1, 9), grid);
  gameFile.landPiece(game);
  expect(game.lines).toBe(ROWS - 1);
  expect(count(game.grid)).toBe(0);
  expect(game.over).toBe(false);
}, { hint: 'The order is lock, clear, spawn, check. Here the lock completes every row, so after the clear the well is empty and the new piece fits.' });

// ---------- update ----------

test('gravity locks a piece that cannot fall any further', () => {
  const game = makeGame(piece(T, 18, 3));
  gameFile.update(game, 500);
  expect(count(game.grid)).toBe(4);
  expect(game.grid[19][4]).toBe(BLUE);
  expect(game.piece.row).toBe(0);
}, { hint: 'In update, tryMove(game, 1, 0) returns false when the drop is refused. That is the moment to call landPiece(game).' });

test('a piece does not lock before gravity\'s next drop', () => {
  const game = makeGame(piece(T, 18, 3));
  gameFile.update(game, 499);
  expect(count(game.grid)).toBe(0);
  expect(game.piece.row).toBe(18);
}, { hint: 'Resting on the floor is not enough. The piece locks when the timer has paid for a drop and the drop is refused.' });

test('a piece that can still fall does not lock', () => {
  const game = makeGame(piece(T, 5, 3));
  gameFile.update(game, 1000);
  expect(count(game.grid)).toBe(0);
  expect(game.piece.row).toBe(7);
}, { hint: 'Call landPiece only when tryMove says the move down was refused.' });

test('the player\'s own moves never lock a piece', () => {
  const game = makeGame(piece(T, 18, 0));
  expect(gameFile.tryMove(game, 1, 0)).toBe(false);
  input.handleKey(game, 'ArrowDown');
  input.handleKey(game, 'ArrowLeft');
  expect(count(game.grid)).toBe(0);
  expect({ row: game.piece.row, col: game.piece.col }).toEqual({ row: 18, col: 0 });
}, { hint: 'Locking belongs in update, where gravity\'s move is refused. tryMove and handleKey stay as they were in the last drill.' });

test('a piece falls, lands, locks and clears a row, all through update', () => {
  const grid = emptyGrid();
  grid[19] = rowWith([0, 1, 2, 6, 7, 8, 9]);
  const game = makeGame(piece(T, 15, 3), grid);
  gameFile.update(game, 1500); // three drops: row 18, resting in the hole
  expect(game.lines).toBe(0);
  gameFile.update(game, 500); // the fourth is refused
  expect(game.lines).toBe(1);
  const after = emptyGrid();
  after[19] = rowWith([4]);
  expect(picture(game.grid)).toEqual(picture(after));
}, { hint: 'This is everything together: update drops the piece, the refused drop calls landPiece, and landPiece locks, clears and counts.' });

test('once the game is over, update changes nothing', () => {
  const game = makeGame(piece(T, 5, 3));
  game.over = true;
  gameFile.update(game, 2000);
  expect({ row: game.piece.row, timer: game.dropTimer, blocks: count(game.grid) }).toEqual({ row: 5, timer: 0, blocks: 0 });
}, { hint: 'The first thing update does is look at game.over. If it is true, return straight away.' });

test('the game ending part-way through a long frame stops that frame', () => {
  const grid = emptyGrid();
  for (let row = 1; row < ROWS; row++) grid[row] = rowWith([0, 1, 2, 3, 4, 5, 6, 7, 8]);
  const game = makeGame(piece(DOT, 0, 0), grid);
  const expected = picture(grid);
  expected[0] = '#' + '.'.repeat(COLS - 1); // the dot locks at row 0, column 0, and nothing else is written
  gameFile.update(game, 5000); // worth ten drops; the first one ends the game
  expect(game.over).toBe(true);
  expect(picture(game.grid)).toEqual(expected);
}, { hint: 'The loop in update keeps paying for drops while the timer has enough. It also has to stop as soon as game.over is true, or the piece that had no room gets locked on top of the stack.' });
