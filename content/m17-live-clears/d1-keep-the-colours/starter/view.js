import { letterCounter } from '@blockfall/badge';
// The rehearsal rig. The hooks under "parts" are your files in src/.
import { drawAvatar } from '@blockfall/art';
import { dropDistance } from './engine/collision.js';
import { gameState } from './engine/game.js';
import { createPiece, pieceCells } from './engine/pieces.js';

const size = 29;
const face = document.createElement('canvas');
face.width = face.height = 224;

function panel(ctx, x, y, width, height, radius, fill, line) {
  ctx.beginPath();
  ctx.roundRect(x, y, width, height, radius);
  ctx.fillStyle = fill;
  ctx.fill();
  if (line) {
    ctx.strokeStyle = line;
    ctx.lineWidth = 1.5;
    ctx.stroke();
  }
}

function text(ctx, value, x, y, px, color = '#f7f8ff', weight = 700, max = 176) {
  ctx.fillStyle = color;
  ctx.font = weight + ' ' + px + 'px system-ui';
  ctx.textAlign = 'center';
  ctx.fillText(value, x, y, max);
}

function landscape(ctx, sky, t, heat) {
  const grad = ctx.createLinearGradient(0, 0, 0, 626);
  for (const [v, c] of [
    [0, '#0e163b'],
    [0.35, '#34468b'],
    [0.56, '#c798c7'],
    [0.64, '#687bb2'],
    [0.92, '#152453'],
    [1, '#0d142f'],
  ]) {
    grad.addColorStop(v, c);
  }
  ctx.fillStyle = grad;
  ctx.fillRect(0, 0, 536, 626);
  for (let i = 0; i < 136; i++) {
    ctx.fillStyle = 'rgba(200,227,255,' + (0.39 + 0.23 * Math.sin(i * 38 + t)) + ')';
    const r = i % 7 ? 1 : 2;
    ctx.fillRect((i * 317 + 1) % 536, 13 + ((i * i * 3 + i) % 254), r, r);
  }
  if (sky) {
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (const [layer, ink] of ['#9059ff', '#26cdff', '#45ffb4'].entries()) {
      const curtain = ctx.createLinearGradient(0, -142, 0, 0);
      curtain.addColorStop(0, ink + '00');
      curtain.addColorStop(0.75, ink + '85');
      curtain.addColorStop(0.94, ink + 'b0');
      curtain.addColorStop(1, ink + '00');
      ctx.fillStyle = curtain;
      for (let x = 0; x <= 536; x += 2) {
        const bottom = sky.ribbon(x / 536, t, heat, layer) * 320;
        const fold = Math.sin(x * 0.14 + 3 * Math.cos(x * 0.05 + t) - t * 0.7);
        ctx.globalAlpha = (0.1 + heat * 0.52) * (0.78 + 0.22 * fold);
        ctx.save();
        ctx.translate(x, bottom);
        ctx.transform(1, 0, -0.16, 1, 0, 0);
        ctx.fillRect(0, -142, 2.2, 142);
        ctx.restore();
      }
    }
    ctx.restore();
  }
  const glow = ctx.createRadialGradient(428, 254, 21, 428, 254, 108);
  glow.addColorStop(0, '#ffdfa35c');
  glow.addColorStop(1, '#ffd4ef00');
  ctx.fillStyle = glow;
  ctx.fillRect(320, 145, 216, 218);
  ctx.beginPath();
  ctx.arc(428, 254, 36, 0, Math.PI * 2);
  ctx.fillStyle = '#ffdfb6';
  ctx.fill();
  // Successively lower ridges and a reflected horizon.
  for (let j = 0; j < 4; j++) {
    ctx.fillStyle = ['#6263a9', '#353d77', '#252956', '#191f49'][j];
    ctx.beginPath();
    ctx.moveTo(0, 389);
    for (let x = 0; x <= 540; x += 5) {
      const lift = Math.min(1, Math.abs(x - 430) / 96);
      const y =
        306 + j * 23 + 8 * Math.sin(x / 15 + j * 4) - lift * (48 - j * 8) + 2 * Math.sin(x * 49);
      ctx.lineTo(x, y);
    }
    ctx.lineTo(540, 389);
    ctx.fill();
  }
  // Fine ridges and nearby firs give the lit water a scale.
  for (let i = 0; i < 90; i++) {
    const x = i * 6.3;
    const foot = 390;
    const h =
      (8 + Math.min(55, Math.abs(x - 440) * 0.36)) * (0.52 + 0.48 * Math.pow(Math.cos(i * 27), 2));
    ctx.fillStyle = '#101936';
    ctx.beginPath();
    ctx.moveTo(x - 7, foot);
    ctx.lineTo(x, foot - h);
    ctx.lineTo(x + 7, foot);
    ctx.fill();
  }
  for (let i = 0; i < 140; i++) {
    const y = (i * 67) % 238;
    const x = 429 + (10 + y * 0.27) * Math.sin(i * 63.75) + 5 * Math.cos(t + i * 14);
    ctx.fillStyle = 'rgba(255,217,193,' + (0.12 + 0.23 * (1 - y / 239)) + ')';
    ctx.fillRect(x - 14, 390 + y, 7 + (i % 29), 1.6);
  }
}

function tile(ctx, x, y, color, pitch) {
  panel(ctx, x + 1, y + 1, pitch - 2, pitch - 2, pitch / 6, color);
  const bevel = ctx.createLinearGradient(0, y + 1, 0, y + pitch - 1);
  bevel.addColorStop(0, '#ffffff80');
  bevel.addColorStop(0.18, '#ffffff0c');
  bevel.addColorStop(0.65, '#ffffff00');
  bevel.addColorStop(1, '#0a153c56');
  panel(ctx, x + 1, y + 1, pitch - 2, pitch - 2, pitch / 6, bevel);
  ctx.fillStyle = '#ffffff88';
  ctx.fillRect(x + pitch * 0.22, y + pitch * 0.13, pitch * 0.34, 1.2);
}

function surface(ctx, grid, parts, env, pulse = 0) {
  if (env.bubbles && parts.film) return parts.film.surface(ctx, grid, parts, pulse);
  for (let r = 0; r < grid.length; r++)
    for (let c = 0; c < grid[r].length; c++) {
      const color = grid[r][c];
      if (!color) continue;
      tile(ctx, c * size, r * size, color, size);
      if (env.step === 7) {
        const mask = parts.links.mask(parts.links.corners(grid, r, c));
        ctx.fillStyle = '#ffffe1';
        if ([3, 7, 11, 15].includes(mask))
          ctx.fillRect((c + 1) * size - 2, (r + 0.5) * size - 2, 4, 4);
        if ([5, 7, 13, 15].includes(mask))
          ctx.fillRect((c + 0.5) * size - 2, (r + 1) * size - 2, 4, 4);
      }
    }
}

function well(ctx, game, parts, env, offset) {
  ctx.save();
  ctx.translate(24, 23 + offset);
  panel(ctx, -6, -6, 302, 592, 12, '#09122dd9', game.over ? '#ff9eae' : '#adcdffb8');
  ctx.beginPath();
  ctx.rect(0, 0, 290, 580);
  ctx.clip();
  ctx.fillStyle = '#96baff16';
  for (let x = 1; x < 10; x++) ctx.fillRect(x * size, 0, 1, 580);
  for (let y = 1; y < 20; y++) ctx.fillRect(0, y * size, 290, 1);
  const active = gameState(game) === 'playing';
  if (active) {
    const depth = dropDistance(game.grid, game.piece);
    const p = game.piece;
    if (env.bubbles && parts.film) {
      ctx.save();
      ctx.translate(p.col * size, (p.row + depth) * size);
      ctx.globalAlpha = 0.34;
      surface(
        ctx,
        p.shape.map((row) => row.map((cell) => (cell ? p.color : null))),
        parts,
        env,
      );
      ctx.restore();
    } else {
      for (const { row, col } of pieceCells(p))
        panel(
          ctx,
          col * size + 3,
          (row + depth) * size + 3,
          size - 6,
          size - 6,
          6,
          p.color + '27',
          p.color + 'ae',
        );
    }
  }
  const pulse = env.note && !env.still ? (parts.links?.pulse(env.age, env.note.distance) ?? 0) : 0;
  surface(ctx, game.grid, parts, env, pulse);
  if (active) {
    const p = game.piece;
    ctx.save();
    ctx.translate(p.col * size, p.row * size);
    surface(
      ctx,
      p.shape.map((row) => row.map((cell) => (cell ? p.color : null))),
      parts,
      env,
    );
    ctx.restore();
  }
  ctx.restore();
}

function picture(ctx, parts, env) {
  for (const { note, age } of env.marks) {
    if (age >= 1200) continue;
    ctx.save();
    ctx.translate(24, 23);
    if (age < 300) {
      const k = 1 - age / 300;
      ctx.globalAlpha = k * 0.78;
      for (const cell of note.cells) {
        const h = env.still ? size - 2 : k * (size - 2);
        const x = cell.col * size;
        const y = (cell.row + 0.5) * size;
        ctx.fillStyle = cell.color;
        ctx.fillRect(x, y - h / 2, size, h);
        ctx.fillStyle = '#fff9';
        ctx.fillRect(x, y - 1, size, 2);
      }
    }
    if (parts.shards && !env.still) {
      for (const fragment of parts.shards.makeBurst(note)) {
        const p = parts.shards.sample(fragment, age);
        if (!p) continue;
        ctx.save();
        ctx.globalAlpha = p.alpha;
        ctx.translate(p.x * size, p.y * size);
        ctx.rotate(p.angle);
        const d = size * (0.33 + 0.5 * p.alpha);
        if (env.bubbles && parts.bubble) {
          const gleam = ctx.createRadialGradient(-d * 0.14, -d * 0.21, 0, 0, 0, d * 0.51);
          gleam.addColorStop(0, 'white');
          gleam.addColorStop(0.25, fragment.color);
          gleam.addColorStop(0.72, fragment.color + '8f');
          gleam.addColorStop(0.95, '#dfedff');
          ctx.fillStyle = gleam;
          ctx.beginPath();
          ctx.arc(0, 0, d * 0.5, 0, Math.PI * 2);
          ctx.fill();
        } else tile(ctx, -d / 2, -d / 2, fragment.color, d);
        ctx.restore();
      }
    }
    ctx.restore();
  }
}

function smallPiece(ctx, type, x, y) {
  if (!type) return text(ctx, '—', x, y + 5, 22, '#9eb4ce');
  const p = createPiece(type);
  const cells = pieceCells(p);
  const xs = cells.map((cell) => cell.col);
  const ys = cells.map((cell) => cell.row);
  const ox = x - 10 * (Math.max(...xs) + Math.min(...xs) + 1);
  const oy = y - 10 * (Math.max(...ys) + Math.min(...ys) + 1);
  for (const { row, col } of cells) tile(ctx, ox + 20 * col, oy + 20 * row, p.color, 20);
}

function badge(ctx, parts, env, x, y, name, n) {
  const sample = parts.energy?.counter(n, env.clock, env.still) ?? {
    power: 0,
    dx: 0,
    scale: 1,
    lean: 0,
  };
  const accent = name === 'B2B' ? '#ffcf76' : '#8cffe5';
  ctx.save();
  ctx.translate(x, y);
  letterCounter(ctx, n, sample, env.still ? 0 : env.clock, name === 'COMBO');
  ctx.restore();
  text(ctx, name, x, y + 53, 17, accent, 800);
}

function sidebar(ctx, game, parts, env, bounce) {
  const center = 424;
  const note = env.note;
  panel(ctx, 333, 17, 184, 207, 14, '#101936bd', '#9cb7e964');
  text(ctx, 'NEXT', 380, 47, 16, '#c9d5f6');
  text(ctx, 'HOLD', 468, 47, 16, '#c9d5f6');
  smallPiece(ctx, game.queue[0], 380, 79);
  smallPiece(ctx, game.hold, 468, 79);
  text(ctx, 'SCORE', center, 137, 16, '#c9d5f6');
  text(ctx, game.score.toLocaleString('en-US'), center, 176, 32);
  text(ctx, `${game.lines} lines  ·  Lv ${game.level}`, center, 205, 18, '#b4e9fc');
  if (parts.mood) {
    const mood = note ? parts.mood.react(env.face, note, env.age) : 'idle';
    const now = env.clock / 1000;
    const since = now - env.age / 1000;
    drawAvatar(
      face.getContext('2d'),
      env.face,
      {
        mood,
        since,
        level: parts.energy.pressure(game.backToBack),
        shades: since,
        fling: mood === 'rage',
        beat: {
          kind: note?.perfect ? 'win' : note?.broke ? 'warning' : 'drop',
          at: since,
          power: note ? 0.8 : 0,
        },
      },
      now,
      -1,
      env.still,
    );
    ctx.drawImage(face, 352, 225, 144, 144);
  } else if (env.step === 4) {
    panel(ctx, 333, 247, 184, 100, 12, '#0d1632da');
    ctx.fillStyle = '#cbcfef66';
    ctx.fillRect(344, 297, 160, 1);
    ctx.beginPath();
    for (let i = 0; i <= 160; i++) {
      const y = parts.impact.offset(note?.distance ?? 16, i * 2.5, env.still);
      ctx.lineTo(344 + i, 297 + y * 8);
    }
    ctx.strokeStyle = '#87f4dc';
    ctx.lineWidth = 2.3;
    ctx.stroke();
    panel(ctx, 340 + Math.min(env.age, 400) * 0.4, 293 + bounce * 8, 8, 8, 4, 'white');
  }
  panel(ctx, 333, 378, 184, 118, 14, '#0d1432e6', '#8fadff69');
  badge(ctx, parts, env, 378, 429, 'B2B', game.backToBack);
  badge(ctx, parts, env, 468, 429, 'COMBO', game.combo);
  const resting = env.step === 1 ? 'Snapshot' : note ? 'Last drop' : 'Ready';
  const normal = note ? note.rows + (note.rows === 1 ? ' line' : ' lines') : resting;
  const label = game.over ? 'Blocked' : parts.director ? env.title || resting : normal;
  panel(ctx, 333, 510, 184, 99, 14, '#101936de', '#8fadff69');
  text(ctx, label, center, 543, 23);
  if (env.step <= 3) {
    const cells = env.saved;
    if (!cells.length) text(ctx, '0 cells', center, 580, 19, '#c9d5f6');
    for (let i = 0; i < cells.length; i++) {
      ctx.fillStyle = cells[i].color;
      ctx.fillRect(346 + (i % 10) * 16, 555 + Math.floor(i / 10) * 11, 14, 9);
    }
  } else if ((env.step === 11 || env.step === 12) && env.sound.length) {
    const span = Math.max(1, ...env.sound.map((n) => n.at + n.ms));
    for (const n of env.sound) {
      ctx.fillStyle = env.age >= n.at && env.age < n.at + n.ms ? '#fff' : '#86edd1';
      ctx.fillRect(
        344 + (n.at / span) * 156,
        595 - Math.min(40, n.hz / 32),
        Math.max(4, (n.ms / span) * 156),
        4,
      );
    }
  } else {
    text(ctx, note ? '+' + note.points + ' pts' : 'Space to drop', center, 581, 19, '#a8efd7');
  }
}

// The scenery is deliberately slower than the playfield. The game still draws every frame.
const backdrop = document.createElement('canvas');
backdrop.width = 536;
backdrop.height = 626;
let skyTick = -1;
let cold = false;
let lastHeat = -1;

export function paint(ctx, game, parts, env) {
  const scale = ctx.canvas.width / 536;
  ctx.setTransform(scale, 0, 0, scale, 0, 0);
  const bounce = env.note ? (parts.impact?.offset(env.note.distance, env.age, env.still) ?? 0) : 0;
  if (env.ocean) ctx.clearRect(0, 0, 536, 626);
  else {
    const tick = env.still ? 0 : Math.floor(env.clock / 50);
    if (tick !== skyTick || cold !== env.still || (env.still && lastHeat !== env.heat)) {
      landscape(backdrop.getContext('2d'), parts.sky, env.still ? 0 : env.clock / 1000, env.heat);
      skyTick = tick;
      cold = env.still;
      lastHeat = env.heat;
    }
    ctx.drawImage(backdrop, 0, 0);
  }
  well(ctx, game, parts, env, bounce);
  picture(ctx, parts, env);
  sidebar(ctx, game, parts, env, bounce);
  return bounce;
}
