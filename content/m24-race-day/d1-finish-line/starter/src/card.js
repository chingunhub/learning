// Shared display. It reads the game and the measurements you supply.
// Drawing must never advance a match or decide its outcome.
import { drawAvatar } from '@blockfall/art';
import { letterCounter } from '@blockfall/badge';
import { dropDistance } from '../engine/collision.js';
import { pieceCells, createPiece } from '../engine/pieces.js';
import { sample } from '../studio/shards.js';
import { offset } from '../studio/impact.js';
import { counter } from '../studio/energy.js';
import { react } from '../studio/mood.js';
import * as links from '../studio/links.js';
import * as bubble from '../studio/bubble.js';
import * as light from '../studio/light.js';
import { surface } from './film.js';

const face = document.createElement('canvas');
face.width = face.height = 232;
const mint = '#83f4d3',
  gold = '#ffce83',
  muted = '#bdc9ea',
  white = '#fafbff';
const dark = '#0a1128e8',
  stroke = '#9aaff349';
const width = 568,
  height = 774;
const brush = { links, bubble, light };

export function time(ms, decimal = 1) {
  const ticks = Math.max(0, Math.floor(ms / 10));
  const mins = Math.floor(ticks / 6000);
  const seconds = String(Math.floor(ticks / 100) % 60).padStart(2, '0');
  const part = decimal
    ? '.' +
      String(ticks % 100)
        .padStart(2, '0')
        .slice(0, decimal)
    : '';
  return mins + ':' + seconds + part;
}

export function panel(ctx, x, y, w, h, fill = dark, border = stroke, r = 12) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
  if (border) {
    ctx.strokeStyle = border;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

export function text(ctx, str, x, y, size, color = white, max = 122, align = 'center', bold = 700) {
  ctx.fillStyle = color;
  ctx.font = bold + ' ' + size + 'px system-ui, sans-serif';
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(String(str), x, y, max);
}

const tiles = new Map();
function tile(ctx, x, y, pitch, color) {
  if (!tiles.has(color)) {
    const cell = document.createElement('canvas');
    cell.width = cell.height = 60;
    const b = cell.getContext('2d');
    panel(b, 1, 1, 58, 58, color, null, 8);
    const tint = b.createLinearGradient(0, 0, 14, 58);
    tint.addColorStop(0, '#ffffff56');
    tint.addColorStop(0.48, '#ffffff00');
    tint.addColorStop(0.5, '#2b1e560b');
    tint.addColorStop(1, '#17113e39');
    panel(b, 1, 1, 58, 58, tint, null, 8);
    panel(b, 6, 5, 48, 5, '#ffffff6b', null, 2);
    panel(b, 6, 50, 48, 5, '#1d12372c', null, 2);
    tiles.set(color, cell);
  }
  ctx.drawImage(tiles.get(color), x, y, pitch, pitch);
}

export function cells(ctx, grid, pitch, soap, pulse = 0) {
  if (soap) {
    ctx.save();
    ctx.scale(pitch / 29, pitch / 29);
    surface(ctx, grid, brush, pulse);
    ctx.restore();
    return;
  }
  for (let y = 0; y < grid.length; y++)
    for (let x = 0; x < grid[y].length; x++)
      if (grid[y][x]) tile(ctx, x * pitch, y * pitch, pitch, grid[y][x]);
}

function preview(ctx, type, x, y, size, soap) {
  if (!type) return text(ctx, '—', x, y, 28, '#909fbe');
  const p = createPiece(type);
  const rows = p.shape
    .filter((row) => row.some(Boolean))
    .map((line) => line.map((c) => (c ? p.color : null)));
  ctx.save();
  ctx.translate(x - (rows[0].length * size) / 2, y - (rows.length * size) / 2);
  cells(ctx, rows, size, soap);
  ctx.restore();
}

function burst(ctx, fx, pitch, still) {
  for (const { note, age } of fx.marks) {
    if (age > 1100) continue;
    ctx.save();
    const alpha = 1 - age / 255;
    if (alpha > 0) {
      const h = still ? 3 : alpha * pitch * 0.62;
      for (const cell of note.cells) {
        ctx.globalAlpha = alpha;
        const x = pitch * cell.col,
          y = (cell.row + 0.5) * pitch;
        ctx.fillStyle = cell.color;
        ctx.fillRect(x, y - h / 2, pitch + 0.3, h);
        ctx.fillStyle = '#fff';
        ctx.fillRect(x, y - 1, pitch + 0.3, 2);
      }
    }
    if (!still)
      for (const f of note.burst ?? []) {
        const point = sample(f, age);
        if (!point) continue;
        ctx.save();
        ctx.translate(point.x * pitch, point.y * pitch);
        ctx.rotate(point.angle);
        ctx.globalAlpha = point.alpha;
        const size = pitch * (0.27 + 0.56 * point.alpha);
        tile(ctx, -size / 2, -size / 2, size, f.color);
        ctx.restore();
      }
    ctx.restore();
  }
}

function field(ctx, g, fx, ui) {
  const bank = ui.bank ?? [];
  const pitch = 600 / (bank.length + g.grid.length);
  const w = pitch * 10;
  const bounce = fx.note ? offset(fx.note.distance, fx.age, ui.still) : 0;
  const cue = fx.note?.rows && fx.age < 350 ? white : ui.color;
  ctx.save();
  ctx.translate(width / 2 - w / 2, 108 + bounce);
  panel(ctx, -4, -4, w + 8, 608, ui.well ?? '#081123ef', g.over ? '#ff839c' : cue, 8);
  ctx.fillStyle = '#b0c4fb17';
  for (let i = 1; i < g.grid.length; i++) ctx.fillRect(0, pitch * i - 0.6, w, 1.2);
  for (let i = 1; i < 10; i++) ctx.fillRect(i * pitch - 0.6, 0, 1.2, pitch * g.grid.length);
  if (ui.art) ui.art(ctx, pitch, w, bank, g.grid.length, fx);
  if (g.piece && !g.over) {
    const p = g.piece;
    const distance = dropDistance(g.grid, p);
    if (distance > 0 && ui.landing) {
      const cells = pieceCells(p).map(({ row, col }) => ({ row: row + distance, col }));
      ui.landing(ctx, cells, pitch, p.color);
    } else if (distance > 0)
      for (const { row, col } of pieceCells(p)) {
        panel(
          ctx,
          col * pitch + 2,
          (row + distance) * pitch + 2,
          pitch - 4,
          pitch - 4,
          p.color + '26',
          p.color + 'b9',
          4,
        );
      }
  }
  const pulse = fx.note && !ui.still ? links.pulse(fx.age, fx.note.distance) : 0;
  cells(ctx, g.grid, pitch, ui.soap, pulse);
  ui.obstacles?.(ctx, g.grid, pitch);
  if (g.piece && !g.over) {
    ctx.save();
    const p = g.piece;
    ctx.beginPath();
    ctx.rect(0, -15, w, 615);
    ctx.clip();
    ctx.translate(p.col * pitch, p.row * pitch);
    cells(
      ctx,
      p.shape.map((r) => r.map((v) => (v ? p.color : null))),
      pitch,
      ui.soap,
    );
    ctx.restore();
  }
  ctx.save();
  ctx.beginPath();
  ctx.rect(-20, -13, w + 40, 625);
  ctx.clip();
  burst(ctx, fx, pitch, ui.still);
  ctx.restore();
  if (ui.incoming) {
    const h = Math.min(600, ui.incoming * pitch);
    panel(ctx, -13, 600 - h, 7, h, '#ff7487', null, 3);
    ctx.fillStyle = '#080e23';
    for (let y = 600 - pitch; y > 600 - h; y -= pitch) ctx.fillRect(-13, y, 7, 2);
  }
  ctx.restore();
}

function counterAt(ctx, count, combo, y, fx, still) {
  ctx.save();
  ctx.translate(66, y);
  if (count > 1) {
    const sample = counter(count, fx.time, still);
    ctx.scale(1.13, 1.13);
    letterCounter(ctx, count, sample, still ? 0 : fx.time, combo);
  } else text(ctx, count, 0, 2, 40, count ? white : '#7382aa', 92);
  ctx.restore();
  text(ctx, combo ? 'COMBO' : 'B2B', 66, y + 51, 20, combo ? mint : gold);
}

function metric(ctx, label, value, x, y, color = white) {
  text(ctx, label, x, y, 19, muted, 103);
  text(ctx, value, x, y + 36, 29, color, 103);
}

export function card(canvas, game, fx, info = {}) {
  const ui = { face: 'stacker', color: mint, heading: 'Blockfall', ...info };
  const ctx = canvas.getContext('2d');
  const compact = canvas.clientHeight > canvas.clientWidth * 1.76;
  const viewWidth = compact ? 344 : width;
  const res = Math.max(
    300,
    Math.min(1300, Math.round(canvas.clientWidth * Math.max(1.6, devicePixelRatio || 1))),
  );
  if (canvas.width !== res || canvas.height !== Math.round((res * height) / viewWidth)) {
    canvas.width = res;
    canvas.height = Math.round((res * height) / viewWidth);
  }
  ctx.setTransform(res / viewWidth, 0, 0, res / viewWidth, 0, 0);
  ctx.clearRect(0, 0, width, height);
  panel(ctx, 8, 9, viewWidth - 16, 81, dark, stroke, 18);
  const mood = ui.mood ?? (game.over ? 'stun' : react(ui.face, fx.note, fx.age));
  const since = (fx.time - fx.age) / 1000;
  drawAvatar(
    face.getContext('2d'),
    ui.face,
    {
      mood,
      since,
      level: fx.heat,
      specialist: ui.specialist,
      beat: {
        at: since,
        kind: fx.note?.perfect ? 'win' : fx.note?.broke ? 'warning' : 'drop',
        power: fx.note?.perfect ? 1 : 0.73,
      },
    },
    fx.time / 1000,
    1,
    ui.still,
  );
  ctx.drawImage(face, 5, -1, 99, 99);
  const desc = [
    ui.heading,
    ui.subtitle,
    game.lines + (game.lines === 1 ? ' line' : ' lines'),
    game.score + (game.score === 1 ? ' point' : ' points'),
    game.over ? 'Out' : game.piece?.type || '',
  ].join('. ');
  if (canvas.getAttribute('aria-label') !== desc) canvas.setAttribute('aria-label', desc);
  if (compact) {
    text(ctx, ui.heading, 104, 34, 28, white, 139, 'left', 800);
    text(ctx, ui.short ?? ui.clock, 322, 34, 25, ui.color, 78, 'right');
    text(ctx, ui.detail ?? ui.subtitle, 104, 67, 23, muted, 218, 'left');
    ctx.save();
    ctx.translate((viewWidth - width) / 2, 0);
    field(ctx, game, fx, ui);
    ctx.restore();
    const label = ui.message || fx.title || ui.hint || '';
    if (label) {
      panel(ctx, 9, 724, viewWidth - 18, 44, dark, stroke);
      text(ctx, label, viewWidth / 2, 746, 25, ui.color, viewWidth - 34);
    }
    return;
  }
  text(ctx, ui.heading, 108, 38, 31, white, 215, 'left', 810);
  text(ctx, ui.subtitle ?? '', 108, 68, 21, ui.color, 235, 'left');
  text(ctx, ui.clock ?? time(0), 542, 46, 37, white, 193, 'right', 780);
  if (ui.progress > 0) {
    panel(ctx, 355, 72, 187, 5, '#ffffff23', null, 3);
    panel(ctx, 355, 72, 187 * Math.min(1, ui.progress), 5, ui.color, null, 3);
  }
  panel(ctx, 8, 106, 115, 118);
  text(ctx, 'HOLD', 66, 134, 20, muted);
  ctx.save();
  ctx.globalAlpha = game.canHold ? 1 : 0.37;
  preview(ctx, game.hold, 66, 181, 23, ui.soap);
  ctx.restore();
  panel(ctx, 8, 237, 115, 236);
  counterAt(ctx, game.backToBack, false, 290, fx, ui.still);
  counterAt(ctx, game.combo, true, 402, fx, ui.still);
  panel(ctx, 8, 486, 115, 224);
  const left = ui.left ?? [
    ['LINES', game.lines],
    ['LEVEL', game.level],
  ];
  left.forEach(([name, n, c], i) => metric(ctx, name, n, 66, 522 + i * 101, c));
  if (ui.renderLeft) ui.renderLeft(ctx, fx);
  panel(ctx, 445, 106, 115, 309);
  text(ctx, 'NEXT', 502, 134, 20, muted);
  for (let i = 0; i < 5; i++)
    preview(ctx, game.queue[i], 502, 178 + i * 52, i === 0 ? 23 : 18, ui.soap);
  panel(ctx, 445, 427, 115, 283);
  const right = ui.right ?? [
    ['POINTS', game.score],
    ['CHAIN', game.backToBack],
    ['LINES', game.lines],
  ];
  right.forEach(([name, n, c], i) => metric(ctx, name, n, 502, 462 + i * 89, c));
  field(ctx, game, fx, ui);
  const message = ui.message || fx.title || ui.hint || '';
  if (message) {
    panel(ctx, 8, 726, 552, 43, dark, stroke);
    text(ctx, message, 284, 747, 23, ui.message ? gold : fx.title ? ui.color : white, 529);
  }
}
