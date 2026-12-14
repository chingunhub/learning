// The level is drawn once per size. Play changes the reflected light,
// the waves and the wisps of colour above the far peaks.
import { ribbon } from '../studio/sky.js';

function random(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 2 ** 32;
  };
}

function poly(ctx, fill, ...points) {
  ctx.beginPath();
  for (let i = 0; i < points.length; i += 2) ctx.lineTo(points[i], points[i + 1]);
  ctx.closePath();
  ctx.fillStyle = fill;
  ctx.fill();
}
function circle(ctx, x, y, r, color) {
  ctx.beginPath();
  ctx.arc(x, y, r, 0, 2 * Math.PI);
  ctx.fillStyle = color;
  ctx.fill();
}
function halo(ctx, x, y, r, color) {
  const shade = ctx.createRadialGradient(x, y, 0, x, y, r);
  shade.addColorStop(0, color);
  shade.addColorStop(1, 'transparent');
  circle(ctx, x, y, r, shade);
}
function gradient(ctx, h, stops) {
  const g = ctx.createLinearGradient(0, 0, 0, h);
  stops.forEach(([at, color]) => g.addColorStop(at, color));
  return g;
}
function pine(ctx, x, base, h, c) {
  ctx.fillStyle = c;
  ctx.fillRect(x - 0.025 * h, base - h, 0.05 * h, h);
  for (let i = 0; i < 4; i++) {
    const top = base - h + h * i * 0.16,
      w = h * (0.095 + 0.029 * i);
    poly(ctx, c, x, top, x - w, top + 0.39 * h, x, top + 0.34 * h, x + w, top + 0.39 * h);
  }
}
function mount(ctx, x, w, y, light, dark, snow) {
  const a = x - w,
    b = x + w;
  const base = 638;
  poly(
    ctx,
    light,
    a,
    base,
    a + w * 0.44,
    y + (base - y) * 0.49,
    x - w * 0.37,
    y + (base - y) * 0.42,
    x,
    y,
    x + w * 0.18,
    y + (base - y) * 0.25,
    x + w * 0.26,
    y + (base - y) * 0.28,
    b,
    base,
  );
  poly(
    ctx,
    dark,
    x,
    y,
    x - w * 0.19,
    y + (base - y) * 0.43,
    x,
    y + (base - y) * 0.38,
    x - w * 0.21,
    base,
    b,
    base,
    x + w * 0.26,
    y + (base - y) * 0.28,
    x + w * 0.18,
    y + (base - y) * 0.25,
  );
  poly(
    ctx,
    snow,
    x,
    y,
    x - w * 0.37,
    y + (base - y) * 0.42,
    x - w * 0.17,
    y + (base - y) * 0.26,
    x - w * 0.21,
    y + (base - y) * 0.35,
    x + w * 0.01,
    y + (base - y) * 0.13,
    x + w * 0.08,
    y + (base - y) * 0.2,
  );
}
function lighthouse(ctx, x, y) {
  ctx.save();
  ctx.translate(x, y);
  poly(ctx, '#111b36', -17, 0, -9, -91, 9, -91, 17, 0);
  poly(ctx, '#495479', -17, 0, -9, -91, -4, -91, -6, 0);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = '#ffc889';
    ctx.fillRect(-5, -69 + i * 21, 3, 7);
  }
  ctx.fillStyle = '#131936';
  ctx.fillRect(-17, -96, 34, 6);
  ctx.fillRect(-12, -118, 24, 24);
  ctx.fillStyle = '#ffca76';
  ctx.fillRect(-10, -114, 20, 15);
  ctx.fillStyle = '#3a294e';
  ctx.fillRect(1, -115, 2, 18);
  poly(ctx, '#121731', -16, -117, 0, -130, 16, -117);
  ctx.fillRect(-0.9, -139, 1.8, 12);
  halo(ctx, 0, -107, 57, '#ffb45188');
  halo(ctx, 0, -107, 24, '#ffda7199');
  ctx.restore();
}
function landscape(canvas, w, h) {
  const k = Math.min(1.45, 1640 / w);
  canvas.width = Math.ceil(w * k);
  canvas.height = Math.ceil(h * k);
  const ctx = canvas.getContext('2d');
  ctx.scale(canvas.width / w, canvas.height / h);
  const rand = random(552);
  ctx.fillStyle = gradient(ctx, h, [
    [0, '#101637'],
    [0.27, '#34397a'],
    [0.48, '#955b98'],
    [0.59, '#fa9688'],
    [0.64, '#ffbf9e'],
    [0.65, '#60547b'],
    [0.76, '#25355e'],
    [1, '#0c1633'],
  ]);
  ctx.fillRect(0, 0, w, h);
  const moonX = w * 0.18;
  halo(ctx, moonX, 206, 165, '#c7aeff48');
  halo(ctx, moonX, 206, 94, '#ffd69347');
  circle(ctx, moonX, 206, 45, '#ffe5bb');
  circle(ctx, moonX - 15, 212, 8, '#ffcdab4d');
  circle(ctx, moonX - 22, 194, 6, '#ffcfad73');
  for (let i = 0; i < w / 8; i++) {
    const x = rand() * w,
      y = 20 + rand() * 374;
    if (Math.hypot(x - moonX, y - 206) > 59) circle(ctx, x, y, 0.5 + rand() * 1.1, '#ecf2ff65');
  }
  for (let i = 0; i < 31; i++) {
    const x = rand() * w,
      y = 228 + rand() * 330,
      r = 45 + rand() * 260;
    poly(
      ctx,
      i % 2 ? '#ffb77e1f' : '#ffc1c12b',
      x - r,
      y,
      x + r * 0.16,
      y - r * 0.04,
      x + r * 0.37,
      y - r * 0.021,
      x + r,
      y,
    );
  }
  for (let col = -160; col < w + 180; col += 147) {
    mount(ctx, col, 220 + rand() * 130, 339 + rand() * 170, '#71669c', '#584c88', '#f6bdb4');
  }
  for (let col = -25; col < w + 190; col += 216) {
    mount(ctx, col, 180 + rand() * 130, 396 + rand() * 150, '#414888', '#30396d', '#b497ba');
  }
  for (let n = 0; n < 3; n++) {
    const c = ['#323861', '#20294d', '#161f3f'][n];
    const base = (x) =>
      562 + 22 * n + 16 * Math.sin(0.016 * x + n * 2.6) + 13 * Math.sin(x * 0.005 - 0.9 + n);
    for (let x = -6; x < w + 8; x += 3) {
      const y = base(x);
      ctx.fillStyle = c;
      ctx.fillRect(x, y, 3.2, 642 - y);
      pine(ctx, x, y + 2, (n + 1) * (4 + rand() * 7), c);
    }
  }
  for (let i = 0; i < 65; i++) {
    const x = rand() * w;
    if (Math.sin(0.018 * x) < -0.23) continue;
    const y = 613 + rand() * 16;
    const f = i % 3 ? '#feaa74' : '#fff7ca';
    halo(ctx, x, y, 7, '#f6a65b66');
    ctx.fillStyle = f;
    ctx.fillRect(x, y, 1 + rand() * 4, 1.7);
  }
  const left = w * 0.116;
  poly(ctx, '#0c1531', 0, 557, left - 40, 580, left, 567, left + 59, 611, left + 109, 638, 0, 638);
  lighthouse(ctx, left, 585);
  for (let i = 0; i < 25; i++) {
    const x = rand() * left * 0.76;
    pine(ctx, x, 574 + x * 0.25, 23 + rand() * 78, '#0d1633');
  }
  ctx.strokeStyle = '#bd92b0';
  ctx.beginPath();
  ctx.moveTo(0, 640);
  ctx.lineTo(w, 640);
  ctx.stroke();
  // A broken, darkened reflection of the skyline.
  for (let y = 0; y < 320; y += 3) {
    const shift = (rand() - 0.5) * (1 + y * 0.18);
    ctx.globalAlpha = 0.38 * (1 - y / 355);
    ctx.drawImage(
      canvas,
      0,
      ((637 - y) * canvas.height) / h,
      canvas.width,
      (3 * canvas.height) / h,
      shift,
      641 + y,
      w,
      3,
    );
  }
  ctx.globalAlpha = 1;
  for (let i = 0; i < w * 0.72; i++) {
    const y = rand() * 333;
    ctx.fillStyle = i % 2 ? '#f2c7ff1b' : '#8ae5ff18';
    ctx.fillRect(rand() * w, 648 + y, (0.1 + rand()) * (7 + 0.13 * y), 1 + rand() * 2);
  }
  // The near bank frames the lake without drawing on the well.
  for (const side of [1, -1]) {
    ctx.save();
    if (side < 0) {
      ctx.translate(w, 0);
      ctx.scale(-1, 1);
    }
    for (let x = 0; x < w * 0.36; x += 5) {
      const y = 808 + (x * 665) / w + Math.sin(x * 0.021) * 12;
      ctx.fillStyle = '#080f24';
      ctx.fillRect(x, y, 5.3, h - y);
      if (rand() < 0.4)
        pine(ctx, x, y + 9, Math.max(6, (1 - x / (w * 0.38)) * (30 + rand() * 145)), '#080f24');
    }
    ctx.restore();
  }
}

export function valley(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const still = document.createElement('canvas');
  let last = -1;
  return (ms, heat, reduced) => {
    const ratio = Math.min(devicePixelRatio || 1, 1.6);
    const ww = Math.round(canvas.clientWidth * ratio),
      hh = Math.round(canvas.clientHeight * ratio);
    if (!ww || !hh) return;
    const w = (ww * 1000) / hh;
    const time = reduced ? 0 : ms / 1000;
    const tick = reduced ? Math.round(heat * 12) : Math.floor(ms / 55);
    if (ww !== canvas.width || hh !== canvas.height || last === -1) {
      canvas.width = ww;
      canvas.height = hh;
      landscape(still, w, 1000);
    } else if (tick === last) return;
    last = tick;
    ctx.setTransform(hh / 1000, 0, 0, hh / 1000, 0, 0);
    ctx.drawImage(still, 0, 0, w, 1000);
    ctx.globalCompositeOperation = 'lighter';
    for (let z = 0; z < 3; z++) {
      const g = gradient(ctx, 450, [
        [0, '#352c7200'],
        [0.65, ['#494c9e', '#196665', '#a34878'][z]],
        [1, 'transparent'],
      ]);
      ctx.globalAlpha = 0.18 + 0.46 * heat;
      ctx.beginPath();
      ctx.moveTo(0, 0);
      for (let x = 0; x <= w + 17; x += 17) {
        const y = 180 + ribbon((1.4 * x) / w, time * 0.38, heat, z) * 245;
        ctx.lineTo(x, y);
      }
      ctx.lineTo(w, 0);
      ctx.fillStyle = g;
      ctx.fill();
    }
    ctx.globalAlpha = 1;
    for (let i = 0; i < 47; i++) {
      const width = 5 + (23 * (i % 9)) / 9;
      const y = 645 + ((i * 117 + time * 11) % 302);
      const x = w * 0.116 + Math.sin(i * 153 + time * 0.92) * (12 + (y - 645) * 0.17);
      ctx.fillStyle = i % 4 ? '#ff906435' : '#ffb1726c';
      ctx.fillRect(x - width * 0.5, y, width, 1 + (i % 3));
    }
    halo(ctx, w * 0.116, 478, 48 + Math.sin(time * 3) * 9, '#ffbd6438');
    ctx.globalCompositeOperation = 'source-over';
  };
}
