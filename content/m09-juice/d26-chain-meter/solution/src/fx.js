import {
  CELL,
  CHAIN_COLORS,
  COLS,
  FX_GRAVITY,
  FX_CAPTION_Y,
  FX_PIECE_LIFE,
  FX_RISE,
  FX_SHARD_LIFE,
  FX_TEXT_LIFE,
  METER_X,
  METER_Y,
  TEXT_COLOR,
} from './config.js';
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

// How big, in pixels, the chain's number is drawn. It grows with the chain, up to a limit.
export function chainSize(chain) {
  return Math.min(14 + chain * 2, 34);
}

// How far, in pixels, the chain's number shakes. Nothing for a short chain, more for a long one, up to a limit.
export function chainShake(chain) {
  return Math.min(Math.max(chain - 2, 0) * 0.5, 4);
}

// The colour of a chain this long: it heats up every three clears, and stays at the hottest.
export function chainColor(chain) {
  return CHAIN_COLORS[Math.min(Math.floor(chain / 3), CHAIN_COLORS.length - 1)];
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
  // A chain that has just been broken shatters: shards fly out from where its number was.
  if (landing.broke >= 2) {
    const count = Math.min(landing.broke * 4, 32);
    for (let i = 0; i < count; i++) {
      fx.items.push({
        kind: 'shard',
        x: METER_X,
        y: METER_Y,
        vx: (fx.random() - 0.5) * 0.4, // pixels per millisecond: left or right
        vy: -fx.random() * 0.35, // and always upwards to begin with
        color: chainColor(landing.broke),
        age: 0,
        life: FX_SHARD_LIFE,
      });
    }
  }
}

// Move every effect on by dt milliseconds, and drop the ones that have finished.
export function updateFx(fx, dt) {
  for (const item of fx.items) {
    item.age += dt;
    if (item.kind === 'shard') {
      // Speed moves the shard, and gravity changes its speed. Using the starting speed approximates the arc.
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vy += FX_GRAVITY * dt;
    }
  }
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
    if (item.kind === 'shard') {
      ctx.fillStyle = item.color;
      ctx.fillRect(item.x, item.y, 4, 4);
    }
  }
  // Put the setting back, or everything drawn after this would be faint too.
  ctx.globalAlpha = 1;
}

// The meters beside the well: the combo, and the back-to-back chain. They are drawn straight from
// the game, every frame. `time` is the milliseconds since the page opened, for the shake.
export function drawMeters(ctx, game, time) {
  ctx.textAlign = 'center';
  if (game.combo >= 2) {
    ctx.fillStyle = TEXT_COLOR;
    ctx.font = '600 14px system-ui, sans-serif';
    ctx.fillText(`${game.combo} COMBO`, METER_X, METER_Y + 44);
  }
  const chain = game.backToBack;
  if (chain >= 2) {
    ctx.fillStyle = chainColor(chain);
    ctx.font = '700 12px system-ui, sans-serif';
    ctx.fillText('B2B', METER_X, METER_Y - 28);
    // Two waves of different lengths, so the number jitters about and never settles into a circle.
    const shake = chainShake(chain);
    const dx = shake * Math.sin(time / 37);
    const dy = shake * Math.cos(time / 53);
    ctx.font = `800 ${chainSize(chain)}px system-ui, sans-serif`;
    ctx.fillText(`x${chain}`, METER_X + dx, METER_Y + dy);
  }
}
