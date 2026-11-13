// The page behind the live preview: your finished game, with one addition for this drill.
// Supplied and read-only.
import { createStage } from '@blockfall/stage';
import { CELL, COLS, ROWS } from './src/config.js';
import * as gameFile from './src/game.js';
import * as gridFile from './src/grid.js';
import { handleKey, releaseKey } from './src/input.js';
import * as kicks from './src/kicks.js';
import { startLoop } from './src/loop.js';
import { drawPanel, PANEL_WIDTH } from './src/panel.js';
import * as render from './src/render.js';
import * as scoring from './src/score.js';

const STEP = 21; // which drill this preview belongs to

const stage = createStage({ width: COLS * CELL + PANEL_WIDTH, height: ROWS * CELL });
const { ctx } = stage;

// One object holds everything the game knows.
const game = gameFile.createGame();

// Time goes in through one door, and the picture is painted from the data.
startLoop((dt) => {
  gameFile.update(game, dt);

  render.drawGrid(ctx, game.grid);
  // During the entry delay the next piece is waiting at the top, and is not shown yet.
  const waiting = typeof gameFile.gameState === 'function' && gameFile.gameState(game) === 'entering';
  if (!waiting) {
    render.drawGhost(ctx, game.grid, game.piece);
    render.drawPiece(ctx, game.piece);
  }
  if (render.drawClearing) render.drawClearing(ctx, game);
  if (render.drawOverlay) render.drawOverlay(ctx, game);
  drawPanel(ctx, game);

  stage.say(notReadyYet());
  stage.status(readOut());
});

// Keys go in through the other door. Your game does its own repeating, so the keyboard's are dropped.
stage.onKey((event) => {
  if (!event.repeat) handleKey(game, event.key);
});
window.addEventListener('keyup', (event) => releaseKey(game, event.key));
// If the page loses the keyboard while a key is down, its keyup never arrives. Let go of everything.
window.addEventListener('blur', () => {
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown']) releaseKey(game, key);
});

// Under the well: the thing this drill adds, in numbers.
function readOut() {
  const keys = 'Enter starts. P pauses. ← → ↓ move, ↑ X Z turn' + (STEP >= 18 ? ', A turns half-way' : '') + ', C holds, Space drops.';
  const show = (ms) => (ms === 0 ? 'instant' : `${ms} ms`);
  if (STEP === 17) return `DAS ${show(game.repeatDelay)}   ARR ${show(game.repeatInterval)}   soft drop ${show(game.softDropInterval)}\n${keys}`;
  if (STEP === 20) return `back-to-back ${game.backToBack === true ? 'ready' : 'no'}   combo ${game.combo}   spins ${game.spins}\n${keys}`;
  if (STEP === 21) {
    const turn = { 0: 'none', 1: 'clockwise', '-1': 'counter-clockwise', 2: 'half' }[game.buffer?.turn ?? 0];
    return `entry delay ${show(game.entryDelay)}   waiting: turn ${turn}, hold ${game.buffer?.hold ? 'yes' : 'no'}\n${keys}`;
  }
  return keys;
}

if (STEP === 21) {
  // A long delay makes buffering easy to feel: press a turn key or C while you wait.
  const delays = [
    ['No delay', 0],
    ['Short', 100],
    ['Long', 600],
  ];
  const buttons = delays.map(([name, ms]) =>
    stage.button(name, () => {
      game.entryDelay = ms;
      for (const b of buttons) b.classList.toggle('on', b.textContent === name);
    }),
  );
  buttons[1].classList.add('on');
}

if (STEP === 17) {
  // Three sets of handling. The numbers are [DAS, ARR, soft drop], in milliseconds.
  const presets = [
    ['Calm', 170, 50, 50],
    ['Quick', 110, 20, 20],
    ['Instant', 100, 0, 0],
  ];
  const buttons = presets.map(([name, das, arr, soft]) =>
    stage.button(name, () => {
      game.repeatDelay = das;
      game.repeatInterval = arr;
      game.softDropInterval = soft;
      for (const b of buttons) b.classList.toggle('on', b.textContent === name);
    }),
  );
  buttons[0].classList.add('on');
}

// ---------------------------------------------------------------------------------------------
// Only for while you are writing this drill: say which part is still missing.
function notReadyYet() {
  const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
  if (STEP >= 17 && !isNumber(game.softDropInterval)) return 'createGame() needs a new field:\nsoftDropInterval.';
  if (STEP >= 18 && typeof kicks.mirrorKicks !== 'function') return 'Add mirrorKicks(kicks) to src/kicks.js, and export it.';
  if (STEP >= 19) {
    if (typeof gridFile.fullRows !== 'function') return 'Add fullRows(grid) to src/grid.js, and export it.';
    if (game.clearing === undefined || !isNumber(game.clearDelay)) return 'createGame() needs two new fields:\nclearing and clearDelay.';
    if (typeof render.drawClearing !== 'function') return 'Add drawClearing(ctx, game) to src/render.js, and export it.';
  }
  if (STEP >= 20) {
    if (typeof scoring.isDifficult !== 'function') return 'Add isDifficult(cleared, spin) to src/score.js, and export it.';
    if (typeof gridFile.isEmptyGrid !== 'function') return 'Add isEmptyGrid(grid) to src/grid.js, and export it.';
    if (typeof game.backToBack !== 'boolean') return 'createGame() needs a new field:\nbackToBack.';
  }
  if (STEP >= 21) {
    if (game.entryTimer === undefined || !isNumber(game.entryDelay)) return 'createGame() needs two new fields:\nentryTimer and entryDelay.';
    if (!game.buffer || typeof game.buffer !== 'object') return 'createGame() needs a new field:\nbuffer: { turn: 0, hold: false }.';
  }
  return '';
}
