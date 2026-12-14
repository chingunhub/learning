// The page behind the live preview. Supplied and read-only.
// It runs your loop, sends key presses to your handleKey, and lets you click blocks into the well.
import { createStage } from '@blockfall/stage';
import { CELL, COLORS, COLS, ROWS } from './src/config.js';
import * as collision from './src/collision.js';
import * as gameFile from './src/game.js';
import * as input from './src/input.js';
import { startLoop } from './src/loop.js';
import { createPiece, pieceCells } from './src/pieces.js';
import { drawGrid, drawPiece } from './src/render.js';

const stage = createStage({ width: COLS * CELL, height: ROWS * CELL });
const { ctx } = stage;
const game = gameFile.createGame();
stage.observe(() => game);
if (gameFile.startGame) gameFile.startGame(game); // only matters if you come back to this drill after step 17: start the game
const TYPES = ['T', 'I', 'S', 'O', 'Z', 'L', 'J'];
const ARROWS = { ArrowLeft: [0, -1, '←'], ArrowRight: [0, 1, '→'], ArrowDown: [1, 0, '↓'] };
let spawned = 0;
let lastKey = '';
let note = ''; // what isn't ready yet, in words

// Some blocks to bump into. Each entry is [row, col, piece letter].
const demo = [
  [19, 0, 'I'], [19, 1, 'I'], [19, 2, 'I'], [19, 3, 'I'],
  [18, 0, 'J'], [18, 1, 'J'], [18, 2, 'J'], [17, 0, 'J'],
  [19, 6, 'O'], [19, 7, 'O'], [18, 6, 'O'], [18, 7, 'O'],
  [19, 8, 'L'], [19, 9, 'L'], [18, 9, 'L'], [17, 9, 'L'],
  [12, 7, 'Z'], [12, 8, 'Z'], [13, 8, 'Z'], [13, 9, 'Z'],
];
function fillDemo() {
  for (const row of game.grid) row.fill(null);
  for (const [row, col, letter] of demo) game.grid[row][col] = COLORS[letter];
}
fillDemo();

function newPiece() {
  game.piece = createPiece(TYPES[++spawned % TYPES.length]);
  game.dropTimer = 0;
  lastKey = '';
}

// The preview's own check, used only for the read-out: would one more row down be blocked?
function landed() {
  if (typeof collision.collides !== 'function') return false;
  try {
    return collision.collides(game.grid, { ...game.piece, row: game.piece.row + 1 }) === true;
  } catch {
    return false;
  }
}

// The first thing that isn't written yet, in the order the brief asks for it.
function missing() {
  let answer;
  try {
    answer = collision.collides(game.grid, createPiece('T'));
  } catch (error) {
    return `collides() threw an error:\n${error.message}`;
  }
  if (typeof answer !== 'boolean') return 'collides() does not answer true or false yet.\nWrite it in src/collision.js.';
  if (typeof gameFile.tryMove !== 'function') return 'Add tryMove(game, dRow, dCol) to src/game.js, and export it.';
  return '';
}

function draw() {
  drawGrid(ctx, game.grid);
  drawPiece(ctx, game.piece);
  const { row, col } = game.piece;
  stage.status(
    `row ${String(row).padStart(2)}   col ${String(col).padStart(2)}   ${lastKey}\n` +
      (landed()
        ? 'Landed. It does not lock yet: that is the next drill.\nPress Enter for a new piece.'
        : 'Click here first, then ← → ↓ move. Click a cell to add or remove a block.'),
  );
  stage.say(note);
}

note = missing();
draw();

startLoop((dt) => {
  try {
    gameFile.update(game, dt);
    if (note.startsWith('update()')) note = '';
  } catch (error) {
    note = `update() threw an error:\n${error.message}`;
  }
  // If nothing stopped the piece, say so and start again from the top.
  if (pieceCells(game.piece).some((cell) => cell.row >= ROWS)) {
    note = missing() || 'The piece fell through the floor.\nupdate() in src/game.js still moves it without asking.';
    newPiece();
  } else if (note.startsWith('The piece fell') && landed()) {
    note = '';
  } else if (!note.startsWith('The piece fell') && !note.startsWith('update()') && !note.startsWith('handleKey()')) {
    note = missing();
  }
  draw();
});

stage.onKey((event) => {
  if (event.key === 'Enter') {
    newPiece();
    return draw();
  }
  const arrow = ARROWS[event.key];
  if (!arrow) return;
  const [dRow, dCol, sign] = arrow;
  const before = { row: game.piece.row, col: game.piece.col };
  // Would this move be allowed? Asked before your handler runs, so the read-out can say what happened.
  let free = false;
  try {
    free = collision.collides(game.grid, { ...game.piece, row: before.row + dRow, col: before.col + dCol }) === false;
  } catch {
    free = false;
  }
  try {
    input.handleKey(game, event.key);
  } catch (error) {
    note = `handleKey() threw an error:\n${error.message}`;
    return draw();
  }
  const moved = game.piece.row !== before.row || game.piece.col !== before.col;
  lastKey = `${sign} ${moved ? 'moved' : 'blocked'}`;
  if (free && !moved && !missing()) note = `handleKey() got '${event.key}' and the piece did not move.\nWrite it in src/input.js.`;
  else if (note.startsWith('handleKey()')) note = '';
  draw();
});

// Click a cell to add or remove a block, so you can build things to bump into.
stage.canvas.addEventListener('click', (event) => {
  const { x, y } = stage.point(event);
  const col = Math.floor(x / CELL);
  const row = Math.floor(y / CELL);
  if (row < 0 || row >= ROWS || col < 0 || col >= COLS) return;
  // Not on top of the piece itself: that would trap it.
  if (pieceCells(game.piece).some((cell) => cell.row === row && cell.col === col)) return;
  game.grid[row][col] = game.grid[row][col] === null ? COLORS.S : null;
  draw();
});

stage.button('New piece', () => {
  newPiece();
  draw();
});
stage.button('Reset blocks', () => {
  fillDemo();
  draw();
});
