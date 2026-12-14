import { CELL, COLS, FX_CAPTION_Y, FX_PIECE_LIFE, FX_RISE, FX_TEXT_LIFE, TEXT_COLOR } from './config.js';
import { describeLanding } from './score.js';

// Effects: things that appear, float and fade. They are not part of the game's rules, so they
// live in an object of their own and never touch `game`.

// A fresh, empty set of effects. `random` is for effects that need luck: leave it out to use Math.random.
export function createFx(random = Math.random) {
  return { items: [], random };
}

// A curve for movement that starts fast and settles: 0 stays 0, 1 stays 1, and the middle is pulled up.
export function easeOut(progress) {
  return 1 - (1 - progress) * (1 - progress);
}

// A piece has landed. Start the effects that go with it.
export function addLandingFx(fx, landing) {
  // Where the piece's box was, in pixels.
  const x = landing.col * CELL;
  const y = landing.row * CELL;
  // A spin sends a small copy of the piece floating up from where it locked.
  if (landing.spin !== 'none') {
    fx.items.push({ kind: 'piece', shape: landing.shape, color: landing.color, x, y, age: 0, life: FX_PIECE_LIFE });
  }
  // Keep the full report in the event. The strip above the board has room for one idea.
  const words = describeLanding(landing);
  const text = landing.perfect ? 'PERFECT CLEAR' : words[0];
  if (text) {
    fx.items = fx.items.filter((item) => item.kind !== 'text');
    fx.items.push({ kind: 'text', text, x: (COLS * CELL) / 2, y: FX_CAPTION_Y, age: 0, life: FX_TEXT_LIFE });
  }
}

// Move every effect on by dt milliseconds, and drop the ones that have finished.
export function updateFx(fx, dt) {
  for (const item of fx.items) item.age += dt;
  fx.items = fx.items.filter((item) => item.age < item.life);
}

// Paint every effect as it is right now.
export function drawFx(ctx, fx) {
  for (const item of fx.items) {
    // How far through its life this effect is, from 0 to 1. Everything else follows from it.
    const progress = item.age / item.life;
    const rise = FX_RISE * easeOut(progress); // floats up quickly, then settles
    ctx.globalAlpha = 1 - progress; // and fades as it goes
    if (item.kind === 'text') {
      ctx.fillStyle = TEXT_COLOR;
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.text, item.x, item.y - rise);
    }
    if (item.kind === 'piece') {
      const half = CELL / 2; // the floating copy is half size
      ctx.fillStyle = item.color;
      item.shape.forEach((line, r) => {
        line.forEach((cell, c) => {
          if (cell) ctx.fillRect(item.x + c * half, item.y - rise + r * half, half - 1, half - 1);
        });
      });
    }
  }
  // Put the setting back, or everything drawn after this would be faint too.
  ctx.globalAlpha = 1;
}
