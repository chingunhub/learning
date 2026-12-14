// An ice shelf under the live well. All release pieces come from the saved rows.
// The scoreboard and captions stay outside these drawing coordinates.
import { panel, text } from './card.js';

const palette = ['#72f9db', '#76f2ff', '#98c5ff', '#cfacff', '#ffa4cd', '#ffbc86', '#fff1a1'];
const tau = Math.PI * 2;
function glow(ctx, x, y, r, c) {
  const glow = ctx.createRadialGradient(x, y, 0, x, y, r);
  glow.addColorStop(0, c);
  glow.addColorStop(1, 'transparent');
  ctx.fillStyle = glow;
  ctx.fillRect(x - r, y - r, 2 * r, 2 * r);
}

function ice(ctx, bank, y, w, cell, now, tier, still) {
  if (!bank.length) return;
  const h = cell * bank.length;
  const color = palette[tier];
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, y, w, h);
  ctx.clip();
  ctx.fillStyle = '#105987';
  ctx.fillRect(0, y, w, h);
  for (let j = 0; j < bank.length; j++) {
    const top = y + j * cell;
    const line = bank[j];
    for (let i = 0; i < 10; i++) {
      const x = i * cell;
      ctx.fillStyle = line[i] + '78';
      ctx.fillRect(x, top, cell, cell);
      // Alternate facets without stamping outlines on every square.
      ctx.fillStyle = (j * 21 + i * 29) % 5 < 2 ? '#eeeaff24' : '#081a4d24';
      ctx.beginPath();
      ctx.moveTo(x, top);
      ctx.lineTo(x + cell, top + cell);
      ctx.lineTo(x, top + cell);
      ctx.fill();
    }
    ctx.fillStyle = '#f5ffff6c';
    ctx.fillRect(0, top, w, 1.2);
    ctx.fillStyle = '#091c5461';
    ctx.fillRect(0, top + cell - 2, w, 2);
  }
  const frost = ctx.createLinearGradient(0, y, 0, y + h);
  frost.addColorStop(0, color + 'cf');
  frost.addColorStop(0.2, '#4bceff37');
  frost.addColorStop(0.72, '#22348964');
  frost.addColorStop(1, '#14165b94');
  ctx.fillStyle = frost;
  ctx.fillRect(0, y, w, h);
  ctx.globalCompositeOperation = 'lighter';
  for (let r = 0; r < 3 + tier; r++) {
    ctx.beginPath();
    const x = (0.1 + 0.12 * r) * w;
    const phase = r * 2.8 + now * (0.54 + tier * 0.096);
    for (let yy = 0; yy <= h + 6; yy += 6) {
      const wave = x + Math.sin(phase + 0.013 * yy) * 24 + Math.sin(phase - 0.042 * yy) * 7;
      ctx.lineTo(wave, y + yy);
    }
    ctx.strokeStyle = r % 2 ? '#8fcfff33' : color + '32';
    ctx.lineWidth = 1.6;
    ctx.stroke();
  }
  if (!still) {
    const speed = 45 + tier * 18;
    const head = (now * speed + (h + 110) * 0.6) % (h + 110);
    const band = ctx.createLinearGradient(0, y + h - head, 0, y + h - head + 105);
    band.addColorStop(0, 'transparent');
    band.addColorStop(0.58, '#ddffff27');
    band.addColorStop(1, 'transparent');
    ctx.fillStyle = band;
    ctx.fillRect(0, y + h - head, w, 105);
  }
  ctx.restore();
  ctx.fillStyle = '#efffff';
  ctx.fillRect(0, y - 1.5, w, 3);
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';
  for (let i = 0; i < 5 + 2 * tier; i++) {
    const eta = (i * 0.618 + now * (0.18 + (i % 3) * 0.055)) % 1;
    const x = (i * 0.381 * w + Math.sin(now * 1.6 + i) * 11 + w) % w;
    const lift = eta * (18 + tier * 6);
    ctx.globalAlpha = (1 - eta) ** 2 * 0.6;
    glow(ctx, x, y - lift, 7 + (i % 3), color + '70');
    ctx.beginPath();
    ctx.arc(x, y - lift, 1.5 + (i % 3) * 0.48, 0, tau);
    ctx.fillStyle = color;
    ctx.fill();
  }
  ctx.restore();
}
function scatter(ctx, burst, age) {
  if (age < 0 || age > 1550 || !burst.lines) return;
  const w = (600 / Math.max(20, burst.lines + Math.min(20, 26 - burst.lines))) * 10;
  const cell = w / 10;
  const origin = 150 - w * 0.5;
  const c = palette[burst.tier];
  ctx.save();
  ctx.beginPath();
  ctx.rect(-10, -8, 320, 616);
  ctx.clip();
  if (age < 540) {
    const t = age / 540;
    ctx.globalAlpha = 0.72 * (1 - t);
    ctx.lineWidth = 3 * (1 - t) + 1;
    ctx.strokeStyle = c;
    ctx.beginPath();
    ctx.roundRect(-12 * t, -9 * t, 300 + 24 * t, 600 + 18 * t, 8 + 12 * t);
    ctx.stroke();
  }
  for (let j = 0; j < burst.lines; j++) {
    const line = burst.bank[burst.lines - 1 - j];
    for (let i = 0; i < 10; i++) {
      const mix = Math.sin(i * 79.13 + j * 154.73) * 27421;
      const z = mix - Math.floor(mix);
      const wait = 5 * j + z * 64;
      const a = Math.min(1, Math.max(0, (age - wait) / (770 + z * 415)));
      if (a >= 1) continue;
      const dir = i < 5 ? -1 : 1;
      const x =
        origin + (i + 0.5) * cell + dir * (127 + z * 186) * Math.sqrt(a) * (1.22 - a * 0.19);
      const y = 600 - (j + 0.5) * cell - (70 + z * 195) * a + 241 * a * a;
      const size = cell * (0.87 - 0.57 * a);
      ctx.save();
      ctx.globalAlpha =
        (1 - a) ** 1.6 * (age < wait ? 0.09 : 0.74) * Math.min(1, 0.15 + Math.abs(x - 150) / 121);
      ctx.translate(x, y);
      ctx.rotate(dir * a * (1.5 + z * 4));
      ctx.scale(Math.max(0.09, Math.abs(Math.cos(a * (5 + z * 4)))), 1);
      ctx.fillStyle = line[i];
      ctx.fillRect(-size / 2, -size / 2, size, size);
      ctx.fillStyle = c;
      ctx.fillRect(-size / 2, -size / 2, size, 2.4);
      ctx.restore();
    }
  }
  ctx.restore();
}

// Supply a visual tier with the attack receipt. The art never decides the attack.
export function crystal(zone, ms, left, tier, burst, age, still) {
  const active = zone.quarters > 0;
  const color = palette[tier];
  const bank = zone.bank;
  return {
    bank,
    color: active ? color : '#87efdb',
    left: [],
    renderLeft(ctx) {
      text(ctx, active ? 'ROOM' : 'ZONE', 66, 517, 20, active ? color : '#c3d3f2', 100);
      text(
        ctx,
        active ? Math.min(20, 26 - bank.length) : Math.floor(zone.charge / 6) + '/4',
        66,
        566,
        39,
        active ? color : '#fff',
        96,
      );
      if (active) {
        text(ctx, 'live rows', 66, 606, 20, '#e5eefe', 102);
        panel(ctx, 21, 638, 90, 7, '#ffffff28', null, 3);
        panel(ctx, 21, 638, 90 * Math.min(1, left / (5000 * zone.quarters)), 7, color, null, 3);
      } else {
        for (let i = 0; i < 4; i++) {
          const y = 638 - i * 13;
          panel(ctx, 28, y, 76, 9, '#334261', null, 3);
          const share = Math.max(0, Math.min(1, zone.charge / 6 - i));
          if (share) panel(ctx, 28, y, 76 * share, 9, share === 1 ? '#8cffd9' : '#95a8fc', null, 3);
        }
      }
      text(
        ctx,
        active ? 'Active' : zone.charge >= 6 ? 'Ready' : zone.charge + ' / 6',
        66,
        678,
        20,
        '#c4dbff',
        100,
      );
    },
    art(ctx, pitch, w, frozen, rows) {
      const now = still ? 0 : ms / 1000;
      if (active) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        for (let side = 0; side < 2; side++) {
          const edge = side ? w : 0;
          const y = 300 + 272 * Math.sin(now * (0.6 + 0.09 * tier) + side * 3.14);
          ctx.fillStyle = color + '77';
          ctx.fillRect(edge - 2, 0, 4, 600);
          glow(ctx, edge, y, 39 + 2 * tier, color + '82');
        }
        ctx.restore();
        ice(ctx, frozen, rows * pitch, w, pitch, now, tier, still);
      }
      if (burst && !still && !active) scatter(ctx, burst, age);
    },
  };
}

export function ring(sound, summary, scale = 1) {
  const notes = [{ hz: 82.41, at: 0, peak: 0.045 * scale, ms: 130, type: 'triangle' }];
  for (let i = 0; i <= summary.tier; i++)
    notes.push({
      hz: 330 * 2 ** ([0, 4, 7, 9, 12, 16, 19][i] / 12),
      at: i * 36,
      peak: 0.024 * scale,
      ms: 118 + 18 * summary.tier,
      type: 'sine',
    });
  sound.melody(notes);
}
