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

export function createFx(random = Math.random) {
  return { items: [], random };
}

export function easeOut(progress) {
  return 1 - (1 - progress) * (1 - progress);
}

export function chainSize(chain) {
  return Math.min(14 + chain * 2, 34);
}

export function chainShake(chain) {
  return Math.min(Math.max(chain - 2, 0) * 0.5, 4);
}

export function chainColor(chain) {
  return CHAIN_COLORS[Math.min(Math.floor(chain / 3), CHAIN_COLORS.length - 1)];
}

export function addLandingFx(fx, landing) {
  const x = landing.col * CELL;
  const y = landing.row * CELL;
  if (landing.spin !== 'none') {
    fx.items.push({
      kind: 'piece',
      shape: landing.shape,
      color: landing.color,
      x,
      y,
      age: 0,
      life: FX_PIECE_LIFE,
    });
  }
  const words = describeLanding(landing);
  const text = landing.perfect ? 'PERFECT CLEAR' : words[0];
  if (text) {
    fx.items = fx.items.filter((item) => item.kind !== 'text');
    fx.items.push({
      kind: 'text',
      text,
      x: (COLS * CELL) / 2,
      y: FX_CAPTION_Y,
      age: 0,
      life: FX_TEXT_LIFE,
    });
  }
  if (landing.broke >= 2) {
    const count = Math.min(landing.broke * 4, 32);
    for (let i = 0; i < count; i++) {
      fx.items.push({
        kind: 'shard',
        x: METER_X,
        y: METER_Y,
        vx: (fx.random() - 0.5) * 0.4,
        vy: -fx.random() * 0.35,
        color: chainColor(landing.broke),
        age: 0,
        life: FX_SHARD_LIFE,
      });
    }
  }
}

export function updateFx(fx, dt) {
  for (const item of fx.items) {
    item.age += dt;
    if (item.kind === 'shard') {
      item.x += item.vx * dt;
      item.y += item.vy * dt;
      item.vy += FX_GRAVITY * dt;
    }
  }
  fx.items = fx.items.filter((item) => item.age < item.life);
}

export function drawFx(ctx, fx) {
  for (const item of fx.items) {
    const progress = item.age / item.life;
    const rise = FX_RISE * easeOut(progress);
    ctx.globalAlpha = 1 - progress;
    if (item.kind === 'text') {
      ctx.fillStyle = TEXT_COLOR;
      ctx.font = '700 22px system-ui, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillText(item.text, item.x, item.y - rise);
    }
    if (item.kind === 'piece') {
      const half = CELL / 2;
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
}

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
    const shake = chainShake(chain);
    const dx = shake * Math.sin(time / 37);
    const dy = shake * Math.cos(time / 53);
    ctx.font = `800 ${chainSize(chain)}px system-ui, sans-serif`;
    ctx.fillText(`x${chain}`, METER_X + dx, METER_Y + dy);
  }
}
