// The page behind the live preview: your finished game, with this part's effects wired in.
// Supplied and read-only. The loop below shows where each new piece of this part plugs in.
import { createStage, createShowcases } from '@blockfall/stage';
import { createScoreStorage, watchGameOver } from './score-storage.js';
import * as bestFile from './src/best.js';
import { BACKGROUND, CELL, COLORS, COLS, ROWS } from './src/config.js';
import * as gameFile from './src/game.js';
import { handleKey, releaseKey } from './src/input.js';
import { startLoop } from './src/loop.js';
import { drawPanel, PANEL_WIDTH } from './src/panel.js';
import { createPiece } from './src/pieces.js';
import * as render from './src/render.js';
import { rotateRight } from './src/rotate.js';
import * as scoring from './src/score.js';
const fxFile = {}; // the effects arrive in the next drill
const audioFile = {}; // sound arrives in the last drill of this part
const soundFile = {};

const STEP = 24; // which drill this preview belongs to: 24 words, 25 floating effects, 26 meters, 27 sound
const GUTTER = 0; // a margin to the left of the well, where the meters live
const WELL = COLS * CELL;
const CAPTION = 0; // reserved for a single line above the play field
const HEIGHT = ROWS * CELL + CAPTION;
const stage = createStage({ width: GUTTER + WELL + PANEL_WIDTH, height: HEIGHT });
const { ctx } = stage;

// One object holds everything the game knows. The effects are kept apart from it: they are not rules.
const game = gameFile.createGame();
stage.observe(() => game);
const demos = createShowcases({
  stage, step: STEP, game, rules: gameFile, createPiece, rotateRight, handleKey, colors: COLORS,
});
const fx = fxFile.createFx ? fxFile.createFx() : null;
const beep = audioFile.createBeeper ? audioFile.createBeeper() : null;
let muted = !!window.blockfallClock; // scrubbing should never retrigger a sound
let time = 0; // milliseconds since the page opened, for anything that wobbles
let said = ''; // the last landing, in your game's own words

const storage = createScoreStorage(() => window.localStorage);
let best = bestFile.loadBest(storage);
const checkGameOver = watchGameOver(game, () => {
  if (demos.practice()) return; // a preset cannot set a personal record
  const result = bestFile.recordResult(storage, game);
  if (result?.best) best = result.best;
});

startLoop((dt) => {
  time += dt;
  gameFile.update(game, dt);
  checkGameOver();
  demos.update(dt);

  // The notes the rules left since the last frame. Each one is read once, and then it is gone.
  const events = gameFile.takeEvents ? gameFile.takeEvents(game) : [];
  for (const event of events) {
    if (event.kind !== 'landing') continue;
    if (scoring.describeLanding) {
      const words = scoring.describeLanding(event);
      said = Array.isArray(words) ? words.join('  ·  ') || '(quiet landing)' : '(waiting for a list of words)';
    }
    if (fx && fxFile.addLandingFx) fxFile.addLandingFx(fx, event);
  }
  if (beep && soundFile.playEvents) soundFile.playEvents(beep, events, muted);
  if (fx && fxFile.updateFx) fxFile.updateFx(fx, dt);

  // Paint. Everything is drawn from the well's own corner, so the margin is a shift to the right.
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, GUTTER + WELL + PANEL_WIDTH, HEIGHT);
  ctx.save();
  ctx.translate(GUTTER, CAPTION);
  render.drawGrid(ctx, game.grid);
  if (gameFile.gameState(game) !== 'entering') {
    render.drawGhost(ctx, game.grid, game.piece);
    render.drawPiece(ctx, game.piece);
  }
  render.drawClearing(ctx, game);
  if (fx && fxFile.drawFx) fxFile.drawFx(ctx, fx);
  if (fxFile.drawMeters) fxFile.drawMeters(ctx, game, time);
  render.drawOverlay(ctx, game);
  drawPanel(ctx, game, best);
  ctx.restore();

  stage.say(notReadyYet());
  stage.status(
    (STEP === 24 ? `your game says: ${said || '(nothing yet)'}` : `combo ${game.combo}   chain ${game.backToBack}` + (STEP >= 27 ? `   sound ${muted ? 'off' : 'on'} (M)` : '')) +
      '\n' + demos.message(),
  );
});

stage.onKey((event) => {
  if (event.repeat) return;
  if (STEP >= 27 && event.key === 'm') muted = !muted;
  handleKey(game, event.key);
  checkGameOver();
});
window.addEventListener('keyup', (event) => releaseKey(game, event.key));
window.addEventListener('blur', () => {
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown']) releaseKey(game, key);
});

// Only for while you are writing this drill: say which part is still missing.
function notReadyYet() {
  if (typeof gameFile.takeEvents !== 'function') return 'Add takeEvents(game) to src/game.js, and export it.';
  if (!Array.isArray(game.events)) return 'createGame() needs a new field:\nevents: [].';
  if (typeof scoring.describeLanding !== 'function') return 'Add describeLanding(landing) to src/score.js, and export it.';
  if (STEP >= 25) {
    if (!fx || !Array.isArray(fx.items)) return 'createFx() should return { items: [], … }.\nWrite it in src/fx.js.';
    for (const name of ['addLandingFx', 'updateFx', 'drawFx']) {
      if (typeof fxFile[name] !== 'function') return `Add ${name}() to src/fx.js, and export it.`;
    }
  }
  if (STEP >= 26 && typeof fxFile.drawMeters !== 'function') return 'Add drawMeters(ctx, game, time) to src/fx.js, and export it.';
  if (STEP >= 27 && typeof soundFile.playEvents !== 'function') return 'Add playEvents(beep, events, muted) to src/sound.js, and export it.';
  return '';
}
