// The page behind the live preview. Supplied and read-only.
// The game so far, with turning on the keyboard and a read-out of what each turn did.
import { createStage } from '@blockfall/stage';
import { CELL, COLORS, COLS, ROWS } from './src/config.js';
import * as gameFile from './src/game.js';
import { handleKey } from './src/input.js';
import { startLoop } from './src/loop.js';
import { pieceCells } from './src/pieces.js';
import { drawGrid, drawPiece } from './src/render.js';
import * as rotate from './src/rotate.js';

const stage = createStage({ width: COLS * CELL, height: ROWS * CELL });
const { ctx } = stage;
const LETTERS = Object.keys(COLORS);
const TURN_KEYS = { ArrowUp: '↻', x: '↻', z: '↺' };
let game = gameFile.createGame();
stage.observe(() => game);
if (gameFile.startGame) gameFile.startGame(game); // only matters if you come back to this drill after step 17: start the game
let last = ''; // what the last turn did, in words
let note = '';

// Rows written as strings, placed at the bottom of the well: '#' is a block, '.' is empty.
function fill(rows) {
  for (const row of game.grid) row.fill(null);
  rows.forEach((line, i) => {
    const row = ROWS - rows.length + i;
    [...line].forEach((ch, col) => {
      if (ch === '#') game.grid[row][col] = COLORS[LETTERS[(row + col) % LETTERS.length]];
    });
  });
}

function newGame(rows) {
  game = gameFile.createGame();
  if (gameFile.startGame) gameFile.startGame(game); // only matters if you come back to this drill after step 17: start the game
  if (rows) fill(rows);
  last = '';
  note = '';
}

const isMatrix = (m) => Array.isArray(m) && m.length > 0 && m.every((row) => Array.isArray(row) && row.length === m.length);

// The first thing that isn't written yet, in the order the brief asks for it.
function missing() {
  const sample = [[1, 2], [3, 4]];
  for (const name of ['rotateRight', 'rotateLeft']) {
    let turned;
    try {
      turned = rotate[name](sample);
    } catch (error) {
      return `${name}() threw an error:\n${error.message}`;
    }
    if (!isMatrix(turned)) return `${name}() does not return a matrix yet.\nWrite it in src/rotate.js.`;
  }
  if (typeof gameFile.tryRotate !== 'function') return 'Add tryRotate(game, direction) to src/game.js, and export it.';
  return '';
}

function draw() {
  drawGrid(ctx, game.grid);
  const piece = game.piece;
  if (isMatrix(piece.shape)) {
    drawPiece(ctx, piece);
    // The piece's box, so you can see that a turn changes what is in it and not where it is.
    const size = piece.shape.length * CELL;
    ctx.save();
    ctx.strokeStyle = 'rgba(232, 236, 245, 0.45)';
    ctx.setLineDash([5, 4]);
    ctx.strokeRect(piece.col * CELL + 0.5, piece.row * CELL + 0.5, size - 1, size - 1);
    ctx.restore();
  }
  if (game.over === true) {
    ctx.save();
    ctx.fillStyle = 'rgba(14, 19, 32, 0.72)';
    ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
    ctx.fillStyle = '#e8ecf5';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game over', (COLS * CELL) / 2, (ROWS * CELL) / 2);
    ctx.restore();
  }
  stage.status(
    `lines ${game.lines}   ${last}\n` +
      (game.over === true
        ? 'Press Enter for a new game.'
        : 'Click here first. ← → ↓ move, ↑ or X turns, Z turns the other way.'),
  );
  stage.say(note);
}

note = missing();
draw();

startLoop((dt) => {
  if (game.over !== true) {
    try {
      gameFile.update(game, dt);
    } catch (error) {
      note = `update() threw an error:\n${error.message}`;
      return draw();
    }
    if (!note.startsWith('handleKey()') && !note.startsWith('The piece')) note = missing();
  }
  draw();
});

stage.onKey((event) => {
  if (event.key === 'Enter') {
    newGame();
    return draw();
  }
  if (game.over === true) return;
  const sign = TURN_KEYS[event.key];
  const before = { shape: JSON.stringify(game.piece.shape), row: game.piece.row, col: game.piece.col, cells: pieceCells(game.piece).length };
  try {
    handleKey(game, event.key);
  } catch (error) {
    note = `handleKey() threw an error:\n${error.message}`;
    return draw();
  }
  if (sign) {
    const turned = JSON.stringify(game.piece.shape) !== before.shape;
    const dRow = game.piece.row - before.row;
    const dCol = game.piece.col - before.col;
    // An O looks the same turned, so "no change" is not a refusal for it.
    if (game.piece.type === 'O') last = `${sign} turned`;
    else if (!turned) last = `${sign} refused`;
    else last = `${sign} turned` + (dRow || dCol ? `, kicked [${dRow}, ${dCol}]` : '');

    if (!isMatrix(game.piece.shape) || pieceCells(game.piece).length !== before.cells)
      note = 'The piece lost its shape after a turn.\nDoes the turned matrix have the same blocks, in new places?';
    else if (!missing() && note.startsWith('The piece')) note = '';
  }
  draw();
});

// Click a cell to add or remove a block.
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
stage.button('Tight spots', () => {
  // A stack with holes that only a turned piece fits: a shaft one cell wide, and a slot two wide.
  newGame([
    '####.###..',
    '####.###..',
    '####.#....',
    '####.#.###',
    '####.#.###',
  ]);
  draw();
});
