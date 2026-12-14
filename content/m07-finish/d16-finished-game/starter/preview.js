// The page behind the live preview, and the last one: this file IS your finished game.
// Supplied and read-only. Almost every name in it is a function you wrote.
import { createStage } from '@blockfall/stage';
import { CELL, COLS, ROWS } from './src/config.js';
import * as gameFile from './src/game.js';
import { handleKey, releaseKey } from './src/input.js';
import { startLoop } from './src/loop.js';
import { drawPanel, PANEL_WIDTH } from './src/panel.js';
import * as render from './src/render.js';

const stage = createStage({ width: COLS * CELL + PANEL_WIDTH, height: ROWS * CELL });
const { ctx } = stage;

// One object holds everything the game knows.
const game = gameFile.createGame();
stage.observe(() => game);

// Time goes in through one door, and the picture is painted from the data.
startLoop((dt) => {
  gameFile.update(game, dt);

  render.drawGrid(ctx, game.grid);
  render.drawGhost(ctx, game.grid, game.piece);
  render.drawPiece(ctx, game.piece);
  if (render.drawOverlay) render.drawOverlay(ctx, game);
  drawPanel(ctx, game);

  stage.say(notReadyYet());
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

stage.status('Enter starts. P pauses.\n← → ↓ move, ↑ X Z turn, C holds, Space drops.');

// ---------------------------------------------------------------------------------------------
// Only for while you are writing this drill: say which part is still missing.
function notReadyYet() {
  if (typeof gameFile.gameState !== 'function') return 'Add gameState(game) to src/game.js, and export it.';
  if (typeof game.started !== 'boolean' || typeof game.paused !== 'boolean')
    return 'createGame() needs two new fields:\nstarted and paused.';
  if (typeof gameFile.startGame !== 'function') return 'Add startGame(game) to src/game.js, and export it.';
  if (typeof gameFile.togglePause !== 'function') return 'Add togglePause(game) to src/game.js, and export it.';
  if (typeof render.drawOverlay !== 'function') return 'Add drawOverlay(ctx, game) to src/render.js, and export it.';
  return '';
}
