// The page behind the live preview: your finished game, with one addition for this drill.
// Supplied and read-only.
import { createStage, createShowcases } from '@blockfall/stage';
import { createScoreStorage, watchGameOver } from './score-storage.js';
import { createPiece } from './src/pieces.js';
import { rotateRight } from './src/rotate.js';
import { CELL, COLORS, COLS, ROWS } from './src/config.js';
import * as bestFile from './src/best.js';
import { BEST_KEY } from './src/config.js';
import * as gameFile from './src/game.js';
import * as gridFile from './src/grid.js';
import { handleKey, releaseKey } from './src/input.js';
import * as kicks from './src/kicks.js';
import { startLoop } from './src/loop.js';
import { drawPanel, PANEL_WIDTH } from './src/panel.js';
import * as render from './src/render.js';
import * as scoring from './src/score.js';

const STEP = 22; // which drill this preview belongs to

const stage = createStage({ width: COLS * CELL + PANEL_WIDTH, height: ROWS * CELL });
const { ctx } = stage;

// One object holds everything the game knows.
const game = gameFile.createGame();
stage.observe(() => game);
const demos = createShowcases({
  stage, step: STEP, game, rules: gameFile, createPiece, rotateRight, handleKey, colors: COLORS,
});

// This exercise deliberately tries a broken save. Its practice record survives a reload.
const storage = createScoreStorage(() => window.localStorage, '.practice');
let best = bestFile.loadBest(storage); // read once, when the page opens
let newBest = false;
const checkGameOver = watchGameOver(game, () => {
  const result = bestFile.recordResult(storage, game);
  if (result && result.best) {
    best = result.best;
    newBest = result.isNew === true;
  }
});

// Time goes in through one door, and the picture is painted from the data.
startLoop((dt) => {
  gameFile.update(game, dt);
  checkGameOver();
  demos.update(dt);
  if (!game.over) newBest = false;

  render.drawGrid(ctx, game.grid);
  // During the entry delay the next piece is waiting at the top, and is not shown yet.
  const waiting = typeof gameFile.gameState === 'function' && gameFile.gameState(game) === 'entering';
  if (!waiting) {
    render.drawGhost(ctx, game.grid, game.piece);
    render.drawPiece(ctx, game.piece);
  }
  if (render.drawClearing) render.drawClearing(ctx, game);
  if (render.drawOverlay) render.drawOverlay(ctx, game);
  drawPanel(ctx, game, best);

  stage.say(notReadyYet());
  stage.status(readOut());
});

// Keys go in through the other door. Your game does its own repeating, so the keyboard's are dropped.
stage.onKey((event) => {
  if (event.repeat) return;
  handleKey(game, event.key);
  checkGameOver();
});
window.addEventListener('keyup', (event) => releaseKey(game, event.key));
// If the page loses the keyboard while a key is down, its keyup never arrives. Let go of everything.
window.addEventListener('blur', () => {
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown']) releaseKey(game, key);
});

// Under the well: the thing this drill adds, in numbers.
function readOut() {
  const record = best && Number.isFinite(best.score) ? `Best ${best.score} pts · ${best.lines} lines` : 'No best yet';
  return `${record}${newBest ? ' · New best!' : ''}\n${demos.message()}`;
}

stage.button('Forget the best', () => {
  try {
    storage.removeItem(BEST_KEY);
  } catch {
    // nothing to forget
  }
  best = bestFile.loadBest(storage);
  newBest = false;
});
stage.button('Store garbage', () => {
  // What a broken save looks like to your loader. Reload the preview afterwards: the game should still start.
  try {
    storage.setItem(BEST_KEY, 'this is not JSON {');
  } catch {
    // the storage refused
  }
  best = bestFile.loadBest(storage);
  newBest = false;
});

// Fast-forward to a loss without touching the normal record.
stage.button('End run', () => {
  if (!game.started || game.over) return;
  game.over = true;
  checkGameOver();
});

// ------
// Only for while you are writing this drill: say which part is still missing.
function notReadyYet() {
  const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);
  if (STEP >= 17 && !isNumber(game.softDropInterval)) return 'createGame() needs a new field:\nsoftDropInterval.';
  if (STEP >= 18 && !Array.isArray(kicks.HALF_KICKS)) return 'Add HALF_KICKS to src/kicks.js, and export it.';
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
  if (STEP >= 22) {
    if (!best || typeof best !== 'object') return 'loadBest() returns nothing yet.\nWrite it in src/best.js.';
  }
  if (STEP >= 21) {
    if (game.entryTimer === undefined || !isNumber(game.entryDelay)) return 'createGame() needs two new fields:\nentryTimer and entryDelay.';
    if (!game.buffer || typeof game.buffer !== 'object') return 'createGame() needs a new field:\nbuffer: { turn: 0, hold: false }.';
  }
  if (!best || !Number.isInteger(best.score) || !Number.isInteger(best.lines))
    return 'loadBest should always return { score, lines }, even when there is no record.';
  if (typeof bestFile.recordResult !== 'function') return 'Add recordResult(storage, game) in src/best.js.';
  return '';
}
