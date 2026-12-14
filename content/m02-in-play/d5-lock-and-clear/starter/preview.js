// The page behind the live preview. Supplied and read-only.
// From this drill on it is a game: pieces land, lock, clear rows, and the stack can reach the top.
import { createStage } from '@blockfall/stage';
import { CELL, COLORS, COLS, ROWS } from './src/config.js';
import { collides } from './src/collision.js';
import * as gameFile from './src/game.js';
import * as gridFile from './src/grid.js';
import { handleKey } from './src/input.js';
import { startLoop } from './src/loop.js';
import { pieceCells } from './src/pieces.js';
import { drawGrid, drawPiece } from './src/render.js';

const stage = createStage({ width: COLS * CELL, height: ROWS * CELL });
const { ctx } = stage;
const LETTERS = Object.keys(COLORS);
let game = gameFile.createGame();
stage.observe(() => game);
if (gameFile.startGame) gameFile.startGame(game); // only matters if you come back to this drill after step 17: start the game
let resting = 0; // how long the piece has sat on something without locking, in milliseconds
let note = '';

// Rows that are full except for a hole, written as strings: '#' is a block, '.' is empty.
function fill(rows) {
  for (const row of game.grid) row.fill(null);
  rows.forEach((line, i) => {
    const row = ROWS - rows.length + i;
    [...line].forEach((ch, col) => {
      if (ch === '#') game.grid[row][col] = COLORS[LETTERS[(row + col) % LETTERS.length]];
    });
  });
}

// The first game starts with a T-shaped hole in the bottom row, right under the first piece.
fill(['##......##', '###...####']);

function newGame(rows) {
  game = gameFile.createGame();
  if (gameFile.startGame) gameFile.startGame(game); // only matters if you come back to this drill after step 17: start the game
  if (rows) fill(rows);
  resting = 0;
  leftFull = false;
  note = '';
}

const isFull = (row) => row.every((cell) => cell !== null);
const blocks = () => game.grid.reduce((sum, row) => sum + row.filter((cell) => cell !== null).length, 0);
let leftFull = false; // did the last lock leave a full row behind?
const landed = () => collides(game.grid, { ...game.piece, row: game.piece.row + 1 });

// The first thing that isn't written yet, in the order the brief asks for it.
function missing() {
  if (typeof gridFile.lockPiece !== 'function') return 'Add lockPiece(grid, piece) to src/grid.js, and export it.';
  if (typeof gridFile.clearRows !== 'function') return 'Add clearRows(grid) to src/grid.js, and export it.';
  if (typeof game.lines !== 'number' || typeof game.over !== 'boolean')
    return 'createGame() needs two new fields:\nlines: 0 and over: false.';
  if (typeof gameFile.landPiece !== 'function') return 'Add landPiece(game) to src/game.js, and export it.';
  return '';
}

function draw() {
  drawGrid(ctx, game.grid);
  drawPiece(ctx, game.piece);
  if (game.over === true) {
    // A veil over the well, so it is plain that the game has stopped.
    ctx.save();
    ctx.fillStyle = 'rgba(14, 19, 32, 0.72)';
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
    ctx.fillStyle = '#e8ecf5';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game over', (COLS * CELL) / 2, (ROWS * CELL) / 2);
    ctx.restore();
  }
  const lines = typeof game.lines === 'number' ? game.lines : '-';
  stage.status(
    `lines ${lines}\n` +
      (game.over === true
        ? 'The new piece had no room. Press Enter for a new game.'
        : 'Click here first, then ← → ↓ move. Click a cell to add or remove a block.'),
  );
  stage.say(note);
}

draw();

startLoop((dt) => {
  if (game.over !== true) {
    const before = game.piece;
    const at = `${before.row},${before.col}`;
    const blocksBefore = blocks();
    try {
      gameFile.update(game, dt);
    } catch (error) {
      note = `update() threw an error:\n${error.message}`;
      return draw();
    }
    const still = game.piece === before && `${game.piece.row},${game.piece.col}` === at;
    resting = still && landed() ? resting + dt : 0;
    // Only update() writes blocks during a frame, so a change in the count means a piece just locked.
    const locked = blocks() !== blocksBefore;
    if (locked) leftFull = game.grid.some(isFull);

    note = missing();
    if (!note && resting > game.dropInterval * 3)
      note = 'The piece has landed and nothing locks it.\nWhat does update() do when the drop is refused?';
    else if (!note && game.grid.length !== ROWS)
      note = `The grid has ${game.grid.length} rows, and it should always have ${ROWS}.\nDoes clearRows() add a row for each one it removes?`;
    else if (!note && leftFull)
      note = 'A piece locked and left a full row in the well.\nDoes landPiece() clear rows after it locks?';
  }
  draw();
});

stage.onKey((event) => {
  if (event.key === 'Enter') {
    newGame();
    return draw();
  }
  if (game.over === true) return;
  handleKey(game, event.key);
  draw();
});

// Click a cell to add or remove a block, so you can set up rows to clear.
stage.canvas.addEventListener('click', (event) => {
  const { x, y } = stage.point(event);
  const col = Math.floor(x / CELL);
  const row = Math.floor(y / CELL);
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS || !game.grid[row]) return;
  if (pieceCells(game.piece).some((cell) => cell.row === row && cell.col === col)) return;
  game.grid[row][col] = game.grid[row][col] === null ? COLORS.S : null;
  draw();
});

stage.button('New game', () => {
  newGame();
  draw();
});
stage.button('Four rows', () => {
  // Four rows with the same one-cell hole. A piece standing on end would clear them all, and that
  // needs rotation, which is the next step. For now: click the holes shut, then let a piece lock.
  newGame(['####.#####', '####.#####', '####.#####', '####.#####']);
  draw();
});
stage.button('Nearly full', () => {
  // A tall stack, to see the end of the game.
  newGame(Array.from({ length: 16 }, (_, i) => (i % 2 ? '#####.####' : '####.#####')));
  draw();
});
