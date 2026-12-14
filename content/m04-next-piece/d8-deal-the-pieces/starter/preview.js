// The page behind the live preview. Supplied and read-only.
// The game, with a side panel that shows what your queue holds.
import { createStage } from '@blockfall/stage';
import { BACKGROUND, CELL, COLORS, COLS, EMPTY, ROWS } from './src/config.js';
import * as bag from './src/bag.js';
import * as gameFile from './src/game.js';
import { handleKey } from './src/input.js';
import { startLoop } from './src/loop.js';
import { pieceCells, SHAPES } from './src/pieces.js';
import { createRandom } from './src/random.js';
import { drawGrid, drawPiece } from './src/render.js';

const WITH_HOLD = false; // the hold box arrives in the next drill
const WELL = COLS * CELL;
const PANEL = 132;
const MINI = 18; // pixels per cell in the side panel
const stage = createStage({ width: WELL + PANEL, height: ROWS * CELL });
const { ctx } = stage;

let seed = Math.floor(Math.random() * 9000) + 1000;
let game;
stage.observe(() => game);
let note = '';
let dealt = []; // the letters taken from the queue so far, oldest first
let stale = false; // did a piece arrive without the queue moving?

function start() {
  try {
    game = gameFile.createGame(createRandom(seed));
    if (gameFile.startGame) gameFile.startGame(game); // only matters if you come back to this drill after step 17: start the game
  } catch (error) {
    note = `createGame() threw an error:\n${error.message}`;
    game = null;
    return;
  }
  dealt = [game.piece?.type];
  stale = false;
  note = '';
}

// The first thing that isn't written yet, in the order the brief asks for it.
function missing() {
  let mixed;
  try {
    mixed = bag.shuffle([1, 2, 3], createRandom(1));
  } catch (error) {
    return `shuffle() threw an error:\n${error.message}`;
  }
  if (!Array.isArray(mixed)) return 'shuffle() does not return an array yet.\nWrite it in src/bag.js.';
  const queue = [];
  try {
    bag.fillQueue(queue, createRandom(1));
  } catch (error) {
    return `fillQueue() threw an error:\n${error.message}`;
  }
  if (queue.length === 0) return 'fillQueue() leaves the queue empty.\nIt is the next one in src/bag.js.';
  try {
    if (bag.takeNext(['T', 'I', 'S', 'O', 'Z', 'L', 'J'], createRandom(1)) === undefined)
      return 'takeNext() returns nothing yet.';
  } catch (error) {
    return `takeNext() threw an error:\n${error.message}`;
  }
  if (!game || !Array.isArray(game.queue))
    return 'The game has no queue yet.\ncreateGame() in src/game.js needs a queue and a random.';
  if (WITH_HOLD && typeof gameFile.holdPiece !== 'function') return 'Add holdPiece(game) to src/game.js, and export it.';
  return '';
}

// One small piece in the side panel, centred in a box four cells wide.
function drawMini(type, top, dim) {
  const shape = SHAPES[type];
  if (!Array.isArray(shape)) return;
  const filled = shape.filter((row) => row.some(Boolean));
  const width = shape.length * MINI;
  const left = WELL + (PANEL - width) / 2;
  ctx.globalAlpha = dim ? 0.35 : 1;
  ctx.fillStyle = COLORS[type] ?? '#7d879c';
  filled.forEach((row, r) => {
    row.forEach((cell, c) => {
      if (cell) ctx.fillRect(left + c * MINI + 1, top + r * MINI + 1, MINI - 2, MINI - 2);
    });
  });
  ctx.globalAlpha = 1;
}

function label(text, y) {
  ctx.fillStyle = '#9fb0d0';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text.toUpperCase(), WELL + PANEL / 2, y);
}

function drawPanel() {
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(WELL, 0, PANEL, ROWS * CELL);
  ctx.fillStyle = EMPTY;
  ctx.fillRect(WELL + 8, 8, PANEL - 16, ROWS * CELL - 16);
  let y = 30;
  if (WITH_HOLD) {
    label('Hold', y);
    if (typeof game.hold === 'string') drawMini(game.hold, y + 12, game.canHold === false);
    y += 96;
  }
  label('Next', y);
  const next = Array.isArray(game.queue) ? game.queue.slice(0, 5) : [];
  next.forEach((type, i) => drawMini(type, y + 14 + i * 58));
}

function draw() {
  if (!game) {
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, WELL + PANEL, ROWS * CELL);
    return stage.say(note);
  }
  drawGrid(ctx, game.grid);
  drawPiece(ctx, game.piece);
  drawPanel();
  if (game.over === true) {
    ctx.save();
    ctx.fillStyle = 'rgba(14, 19, 32, 0.72)';
    ctx.fillRect(0, 0, WELL, ROWS * CELL);
    ctx.fillStyle = '#e8ecf5';
    ctx.font = '600 22px system-ui, sans-serif';
    ctx.textAlign = 'center';
    ctx.fillText('Game over', WELL / 2, (ROWS * CELL) / 2);
    ctx.restore();
  }
  // The pieces so far, in groups of seven: with bags, every full group has one of each letter.
  const groups = [];
  for (let i = 0; i < dealt.length; i += 7) groups.push(dealt.slice(i, i + 7).join(''));
  stage.status(
    `seed ${seed}   lines ${game.lines}\n` +
      `dealt ${groups.slice(-3).join(' ')}\n` +
      (game.over === true ? 'Press Enter for a new game.' : '← → ↓ move, ↑ or X turns, Z turns back' + (WITH_HOLD ? ', C holds.' : '.')),
  );
  stage.say(note);
}

start();
note = note || missing();
draw();

// Which letters left the front of the queue since `before` was copied? Add them to `dealt`.
function track(before) {
  const now = Array.isArray(game.queue) ? game.queue : [];
  for (let k = 0; k <= before.length; k++) {
    if (before.slice(k).every((type, i) => now[i] === type)) {
      dealt.push(...before.slice(0, k));
      return k;
    }
  }
  return 0;
}
const copyQueue = () => (game && Array.isArray(game.queue) ? [...game.queue] : []);

startLoop((dt) => {
  if (game && game.over !== true) {
    const before = game.piece;
    const queueBefore = copyQueue();
    try {
      gameFile.update(game, dt);
    } catch (error) {
      note = `update() threw an error:\n${error.message}`;
      return draw();
    }
    const taken = track(queueBefore);
    note = missing();
    // A different piece at the top with nothing taken from the queue: it came from somewhere else.
    if (!note && game.piece !== before && game.piece.row === 0 && before.row > 0 && taken === 0) stale = true;
    if (taken > 0) stale = false;
    if (!note && stale) note = 'A new piece came into play and the queue did not move.\nDoes landPiece() take its piece from the queue?';
  }
  draw();
});

stage.onKey((event) => {
  if (event.key === 'Enter') {
    seed = Math.floor(Math.random() * 9000) + 1000;
    start();
    return draw();
  }
  if (!game || game.over === true) return;
  const queueBefore = copyQueue();
  try {
    handleKey(game, event.key);
  } catch (error) {
    note = `handleKey() threw an error:\n${error.message}`;
  }
  track(queueBefore);
  draw();
});

stage.button('New game', () => {
  seed = Math.floor(Math.random() * 9000) + 1000;
  start();
  draw();
});
stage.button('Same game again', () => {
  // The same seed: your game should deal exactly the same pieces as last time.
  start();
  draw();
});
