// The page behind the live preview. Supplied and read-only.
// The whole game so far, with a read-out under the well for the thing this drill adds.
import { createStage } from '@blockfall/stage';
import { BACKGROUND, CELL, COLORS, COLS, EMPTY, ROWS } from './src/config.js';
import * as collision from './src/collision.js';
import * as gameFile from './src/game.js';
import * as input from './src/input.js';
import * as levels from './src/levels.js';
import { startLoop } from './src/loop.js';
import { createPiece, SHAPES } from './src/pieces.js';
import { createRandom } from './src/random.js';
import * as render from './src/render.js';
import * as scoring from './src/score.js';

const STEP = 15; // which drill this preview belongs to
const WELL = COLS * CELL;
const PANEL = 132;
const MINI = 18; // pixels per cell in the side panel
const stage = createStage({ width: WELL + PANEL, height: ROWS * CELL });
const { ctx } = stage;

let seed = Math.floor(Math.random() * 9000) + 1000;
let game;
stage.observe(() => game);
let note = '';
let speed = null; // a drop interval picked with the buttons, kept from one game to the next
let feel = null; // [repeatDelay, repeatInterval] picked with the buttons
let award = ''; // what the last points were for, in words

function start() {
  try {
    game = gameFile.createGame(createRandom(seed));
    if (gameFile.startGame) gameFile.startGame(game); // only matters if you come back to this drill after step 17: start the game
  } catch (error) {
    note = `createGame() threw an error:\n${error.message}`;
    game = null;
    return;
  }
  if (speed) game.dropInterval = speed;
  if (feel) [game.repeatDelay, game.repeatInterval] = feel;
  award = '';
  note = '';
}

const isNumber = (value) => typeof value === 'number' && Number.isFinite(value);

// The first thing that isn't written yet, in the order the brief asks for it.
function missing() {
  if (!game) return note;
  if (typeof collision.dropDistance !== 'function') return 'Add dropDistance(grid, piece) to src/collision.js, and export it.';
  if (typeof render.drawGhost !== 'function') return 'Add drawGhost(ctx, grid, piece) to src/render.js, and export it.';
  if (typeof gameFile.hardDrop !== 'function') return 'Add hardDrop(game) to src/game.js, and export it.';
  if (STEP >= 11 && !(isNumber(game.lockTimer) && isNumber(game.lockResets) && isNumber(game.lockDelay)))
    return 'createGame() needs three new fields:\nlockTimer, lockResets and lockDelay.';
  if (STEP >= 12) {
    if (!(isNumber(game.moveDir) && isNumber(game.moveTimer) && typeof game.softDrop === 'boolean'))
      return 'createGame() needs moveDir, moveTimer and softDrop.';
    if (!(isNumber(game.repeatDelay) && isNumber(game.repeatInterval))) return 'createGame() needs repeatDelay and repeatInterval.';
    if (typeof input.releaseKey !== 'function') return 'Add releaseKey(game, key) to src/input.js, and export it.';
  }
  if (STEP >= 13) {
    let points;
    try {
      points = scoring.clearScore(1, 0);
    } catch (error) {
      return `clearScore() threw an error:\n${error.message}`;
    }
    if (!isNumber(points)) return 'clearScore() does not return a number yet.\nWrite it in src/score.js.';
    if (!(isNumber(game.score) && isNumber(game.combo))) return 'createGame() needs two new fields:\nscore and combo.';
  }
  if (STEP >= 14) {
    if (typeof collision.isWedged !== 'function') return 'Add isWedged(grid, piece) to src/collision.js, and export it.';
    if (!(typeof game.lastTurn === 'boolean' && isNumber(game.spins))) return 'createGame() needs two new fields:\nlastTurn and spins.';
  }
  if (STEP >= 15) {
    let level;
    let interval;
    try {
      level = levels.levelFor(0);
      interval = levels.dropIntervalFor(1);
    } catch (error) {
      return `src/levels.js threw an error:\n${error.message}`;
    }
    if (!isNumber(level)) return 'levelFor() does not return a number yet.\nWrite it in src/levels.js.';
    if (!isNumber(interval)) return 'dropIntervalFor() does not return a number yet.';
    if (!isNumber(game.level)) return 'createGame() needs a new field: level.';
  }
  return '';
}

// One small piece in the side panel.
function drawMini(type, top, dim) {
  const shape = SHAPES[type];
  if (!Array.isArray(shape)) return;
  const filled = shape.filter((row) => row.some(Boolean));
  const left = WELL + (PANEL - shape.length * MINI) / 2;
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
  label('Hold', 30);
  if (typeof game.hold === 'string') drawMini(game.hold, 42, game.canHold === false);
  label('Next', 126);
  game.queue.slice(0, 5).forEach((type, i) => drawMini(type, 140 + i * 58));
  label('Score', 470);
  ctx.fillStyle = '#e8ecf5';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(isNumber(game.score) ? String(game.score) : '-', WELL + PANEL / 2, 496);
  label(`Lines ${game.lines}`, 530);
  label(`Level ${isNumber(game.level) ? game.level : '-'}`, 552);
}

function bar(value, max) {
  const filled = Math.max(0, Math.min(12, Math.round((value / max) * 12)));
  return '█'.repeat(filled) + '░'.repeat(12 - filled);
}

function readOut() {
  const combo = isNumber(game.combo) ? game.combo : '-';
  const spins = STEP >= 14 ? `   spins ${isNumber(game.spins) ? game.spins : '-'}` : '';
  const turned = STEP >= 14 && game.lastTurn === true ? '   last: a turn' : '';
  return `gravity ${game.dropInterval} ms   combo ${combo}${spins}${turned}\n${award || 'Clear rows, or hard-drop with Space, to score.'}`;
}

// Compare the game before and after something happened, and put the award into words.
function snapshot() {
  return { score: game.score, lines: game.lines, combo: game.combo, spins: game.spins };
}
function describe(before) {
  if (!isNumber(game.score) || !isNumber(before.score)) return;
  const points = game.score - before.score;
  const rows = game.lines - before.lines;
  if (points === 0 && rows === 0) return;
  const why = [];
  if (isNumber(game.spins) && game.spins > before.spins) why.push('a spin');
  if (rows > 0) why.push(rows === 1 ? '1 row' : `${rows} rows`);
  if (rows > 0 && before.combo > 0) why.push(`combo ${before.combo}`);
  if (why.length === 0) why.push('hard drop');
  award = `+${points}  ${why.join(', ')}`;
}

function draw() {
  if (!game) {
    ctx.fillStyle = BACKGROUND;
    ctx.fillRect(0, 0, WELL + PANEL, ROWS * CELL);
    return stage.say(note);
  }
  render.drawGrid(ctx, game.grid);
  if (typeof render.drawGhost === 'function') {
    try {
      render.drawGhost(ctx, game.grid, game.piece);
    } catch (error) {
      note = `drawGhost() threw an error:\n${error.message}`;
    }
  }
  // If the ghost left the pen faint, the piece would be faint too. Say so instead of hiding it.
  const faint = ctx.globalAlpha !== 1;
  render.drawPiece(ctx, game.piece);
  ctx.globalAlpha = 1;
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
  stage.status(game.over === true ? `lines ${game.lines}\nPress Enter for a new game.` : readOut());
  stage.say(faint && !note ? 'The piece is faint as well as the ghost.\nDoes drawGhost() put globalAlpha back to 1?' : note);
}

start();
note = note || missing();
draw();

startLoop((dt) => {
  if (game && game.over !== true) {
    const before = snapshot();
    try {
      gameFile.update(game, dt);
    } catch (error) {
      note = `update() threw an error:\n${error.message}`;
      return draw();
    }
    describe(before);
    note = missing();
  }
  draw();
});

function press(key) {
  try {
    input.handleKey(game, key);
  } catch (error) {
    note = `handleKey() threw an error:\n${error.message}`;
  }
}
function release(key) {
  if (typeof input.releaseKey !== 'function') return;
  try {
    input.releaseKey(game, key);
  } catch (error) {
    note = `releaseKey() threw an error:\n${error.message}`;
  }
}

stage.onKey((event) => {
  if (event.key === 'Enter') {
    if (event.repeat) return;
    seed = Math.floor(Math.random() * 9000) + 1000;
    start();
    return draw();
  }
  if (!game || game.over === true) return;
  // From drill 12 on, your own code does the repeating, so the keyboard's repeats are thrown away.
  if (STEP >= 12 && event.repeat) return;
  const before = snapshot();
  press(event.key);
  describe(before);
  draw();
});

if (STEP >= 12) {
  window.addEventListener('keyup', (event) => {
    if (!game) return;
    release(event.key);
    draw();
  });
  // If the page loses the keyboard while a key is down, the keyup never arrives. Let go of everything.
  window.addEventListener('blur', () => {
    if (!game) return;
    for (const key of ['ArrowLeft', 'ArrowRight', 'ArrowDown']) release(key);
  });
}

stage.button('New game', () => {
  seed = Math.floor(Math.random() * 9000) + 1000;
  start();
  draw();
});

if (STEP === 15) {
  stage.button('+10 lines', () => {
    // A shortcut for trying the speed curve. The level follows at the next landing.
    if (game && isNumber(game.lines)) game.lines += 10;
    draw();
  });
}

if (STEP === 14) {
  stage.button('T slot', () => {
    // A slot with an overhang, and a T to put in it. Turn the T to point left (Z), let it sink
    // until it rests, then turn it again (Z): it swings in under the overhang.
    start();
    if (!game) return;
    for (let col = 0; col < COLS; col++) {
      if (col !== 4) game.grid[ROWS - 1][col] = COLORS.J;
      if (col < 3 || col > 5) game.grid[ROWS - 2][col] = COLORS.L;
    }
    game.grid[ROWS - 3][5] = COLORS.S;
    game.grid[ROWS - 3][6] = COLORS.S;
    game.piece = createPiece('T');
    draw();
  });
}

if (STEP === 11) {
  const speeds = [
    ['Slow', 1000],
    ['Normal', 500],
    ['Fast', 60],
  ];
  const buttons = speeds.map(([name, interval]) =>
    stage.button(name, () => {
      speed = interval;
      if (game) game.dropInterval = interval;
      for (const b of buttons) b.classList.toggle('on', b.textContent === name);
    }),
  );
  buttons[1].classList.add('on');
}

if (STEP === 12) {
  const feels = [
    ['Sluggish', 400, 120],
    ['Normal', 170, 50],
    ['Snappy', 110, 20],
  ];
  const buttons = feels.map(([name, delay, interval]) =>
    stage.button(name, () => {
      feel = [delay, interval];
      if (game) [game.repeatDelay, game.repeatInterval] = feel;
      for (const b of buttons) b.classList.toggle('on', b.textContent === name);
    }),
  );
  buttons[1].classList.add('on');
}
