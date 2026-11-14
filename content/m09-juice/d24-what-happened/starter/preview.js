// The page behind the live preview: your finished game, with this part's effects wired in.
// Supplied and read-only. The loop below shows where each new piece of this part plugs in.
import { createStage } from '@blockfall/stage';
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
const GUTTER = 116; // a margin to the left of the well, where the meters live
const WELL = COLS * CELL;
const HEIGHT = ROWS * CELL;
const stage = createStage({ width: GUTTER + WELL + PANEL_WIDTH, height: HEIGHT });
const { ctx } = stage;

// One object holds everything the game knows. The effects are kept apart from it: they are not rules.
const game = gameFile.createGame();
const fx = fxFile.createFx ? fxFile.createFx() : null;
const beep = audioFile.createBeeper ? audioFile.createBeeper() : null;
let muted = false;
let time = 0; // milliseconds since the page opened, for anything that wobbles
let said = ''; // the last landing, in your game's own words
let lockDelay = null; // a set-up lengthens the lock delay for one piece; this is the value to put back

let storage;
try {
  storage = window.localStorage;
} catch {
  storage = { getItem: () => null, setItem: () => {}, removeItem: () => {} };
}
let best = bestFile.loadBest(storage);
let wasOver = false;

startLoop((dt) => {
  time += dt;
  gameFile.update(game, dt);

  // The notes the rules left since the last frame. Each one is read once, and then it is gone.
  const events = gameFile.takeEvents ? gameFile.takeEvents(game) : [];
  for (const event of events) {
    if (event.kind !== 'landing') continue;
    if (scoring.describeLanding) said = scoring.describeLanding(event).join('  ·  ') || said;
    if (fx && fxFile.addLandingFx) fxFile.addLandingFx(fx, event);
    if (lockDelay !== null) {
      game.lockDelay = lockDelay;
      lockDelay = null;
    }
  }
  if (beep && soundFile.playEvents) soundFile.playEvents(beep, events, muted);
  if (fx && fxFile.updateFx) fxFile.updateFx(fx, dt);

  const over = game.over === true;
  if (over && !wasOver) best = bestFile.recordResult(storage, game).best;
  wasOver = over;

  // Paint. Everything is drawn from the well's own corner, so the margin is a shift to the right.
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, GUTTER + WELL + PANEL_WIDTH, HEIGHT);
  ctx.save();
  ctx.translate(GUTTER, 0);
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
      '\nEnter starts. P pauses. ← → ↓ move, ↑ X Z A turn, C holds, Space drops.',
  );
});

stage.onKey((event) => {
  if (event.repeat) return;
  if (STEP >= 27 && event.key === 'm') muted = !muted;
  handleKey(game, event.key);
});
window.addEventListener('keyup', (event) => releaseKey(game, event.key));
window.addEventListener('blur', () => {
  for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown']) releaseKey(game, key);
});

// ---------------------------------------------------------------------------------------------
// Set-ups: blocks at the bottom of the well and a piece to finish the job, so you can try one
// thing again and again without playing for it. They keep your score, combo and chain.
const B = ROWS - 1;
function setUp(lines, type, turns, row, col) {
  if (gameFile.gameState(game) === 'title' || game.over === true) gameFile.startGame(game);
  if (gameFile.gameState(game) !== 'playing') return;
  for (const cells of game.grid) cells.fill(null);
  game.grid[2][COLS - 1] = COLORS.J; // one stray block, so a clear is not a perfect clear
  lines.forEach((line, i) => {
    [...line].forEach((ch, c) => {
      if (ch === '#') game.grid[ROWS - lines.length + i][c] = COLORS['JLSZ'[(i + c) % 4]];
    });
  });
  let piece = createPiece(type);
  for (let i = 0; i < turns; i++) piece = { ...piece, shape: rotateRight(piece.shape), rotation: i + 1 };
  game.piece = { ...piece, row, col };
  game.lastTurn = false;
  game.dropTimer = 0;
  game.lockTimer = 0;
  // Time to press the key before a resting piece locks. Put back after the landing.
  if (lockDelay === null) lockDelay = game.lockDelay;
  game.lockDelay = 4000;
}
// Spin: press X. The S is kicked down into a slot and hooks under the stack: a full spin.
stage.button('Spin', () => setUp(['##..######', '#..#######'], 'S', 1, B - 3, 0));
// Mini spin: press Z. The S is kicked sideways into a notch that is open above.
stage.button('Mini spin', () => setUp(['###..#####', '####.#####'], 'S', 1, B - 2, 2));
stage.button('Quad', () => setUp(['.#########', '.#########', '.#########', '.#########'], 'I', 1, 4, -2));
stage.button('Easy clear', () => setUp(['..########', '..########'], 'O', 0, 6, 0));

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
