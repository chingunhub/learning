// The page behind the live preview. Supplied and read-only.
// The game so far, and a small lab for turns: set-ups for the tricks, and a read-out of which try each turn took.
import { createStage } from '@blockfall/stage';
import { CELL, COLORS, COLS, ROWS } from './src/config.js';
import * as gameFile from './src/game.js';
import { handleKey } from './src/input.js';
import * as kicks from './src/kicks.js';
import { startLoop } from './src/loop.js';
import { createPiece, pieceCells } from './src/pieces.js';
import { drawGrid, drawPiece } from './src/render.js';
import { rotateRight } from './src/rotate.js';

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
  if (!Number.isInteger(game.piece.rotation)) return 'createPiece() needs a new field:\nrotation: 0.';
  for (const name of ['negateKicks', 'mirrorKicks']) {
    if (typeof kicks[name] !== 'function') return `Add ${name}(kicks) to src/kicks.js, and export it.`;
    let out;
    try {
      out = kicks[name]([[1, 1]]);
    } catch (error) {
      return `${name}() threw an error:\n${error.message}`;
    }
    if (!Array.isArray(out)) return `${name}() does not return a list yet.`;
  }
  for (const name of ['MAIN_TABLE', 'LONG_TABLE']) {
    if (!kicks[name] || typeof kicks[name] !== 'object') return `Add ${name} to src/kicks.js, and export it.`;
    if (Object.keys(kicks[name]).length < 8) return `${name} has ${Object.keys(kicks[name]).length} of its 8 turns so far.`;
  }
  if (typeof kicks.kicksFor !== 'function') return 'Add kicksFor(piece, to) to src/kicks.js, and export it.';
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
    `facing ${Number.isInteger(game.piece.rotation) ? game.piece.rotation : '-'}   ${last}\n` +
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
  const before = { shape: JSON.stringify(game.piece.shape), row: game.piece.row, col: game.piece.col, cells: pieceCells(game.piece).length, piece: game.piece };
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
    else {
      // Which entry of the list for this turn was it? Asked of your own kicksFor.
      let which = '';
      try {
        const list = kicks.kicksFor(before.piece, game.piece.rotation);
        const at = list.findIndex(([r, c]) => r + 0 === dRow && c + 0 === dCol);
        if (at >= 0) which = `, try ${at + 1} of ${list.length}`;
      } catch {
        which = '';
      }
      last = `${sign} ${before.piece.rotation}>${game.piece.rotation}  kick [${dRow}, ${dCol}]${which}`;
    }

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
// A set-up: blocks at the bottom of the well, and a piece placed and turned ready for one trick.
// Gravity is switched off, so you can turn the piece back and forth and watch where it goes.
function setUp(rows, type, turns, row, col, tip) {
  newGame(rows);
  let piece = createPiece(type);
  for (let i = 0; i < turns; i++) piece = { ...piece, shape: rotateRight(piece.shape), rotation: i + 1 };
  game.piece = { ...piece, row, col };
  game.dropInterval = 3600000;
  game.dropTimer = 0;
  if ('lockDelay' in game) game.lockDelay = 3600000; // only matters if you come back here later
  last = tip;
  note = missing();
  draw();
}
const B = ROWS - 1;
stage.button('Triple twist', () =>
  setUp(['....#.....', '..........', '####.#####', '###..#####', '####.#####'], 'T', 0, B - 4, 2, 'Press Z. Then X to turn it back.'),
);
stage.button('Mirrored', () =>
  setUp(['.....#....', '..........', '#####.####', '#####..###', '#####.####'], 'T', 0, B - 4, 5, 'Press X or ↑. Then Z to turn it back.'),
);
stage.button('S twist', () => setUp(['..........', '...#......', '##..######', '#..#######'], 'S', 1, B - 3, 0, 'Press X or ↑.'));
stage.button('Long at the wall', () => setUp([], 'I', 1, 8, -2, 'Press X, or Z. Both lay it down against the wall.'));
