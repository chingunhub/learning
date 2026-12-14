// The spare surface. It uses the same packed wave, colour channels and game
// clock as the shader. All geometry here is in fractions of the view height.
import { point, ink } from './pixels.js';

// Only build a tiny light sprite once. Revisit the first drill of this chapter.
function pearl() {
  const size = 48;
  const light = document.createElement('canvas');
  light.width = light.height = size;
  const ctx = light.getContext('2d');
  const pixels = ctx.createImageData(size, size);
  for (let row = 0; row < size; row++) {
    for (let col = 0; col < size; col++) {
      const [x, y] = point(col, row, size, size);
      const d = Math.hypot(x, y);
      const a = 0.6 * ink(d - 0.045, 0.04) + 0.4 * ink(d - 0.13, 0.33);
      pixels.data.set([142, 229, 255, Math.round(a * 255)], (row * size + col) * 4);
    }
  }
  ctx.putImageData(pixels, 0, 0);
  return light;
}

const turn = Math.PI * 2;

function halo(ctx, size, colour, strength) {
  const gradient = ctx.createRadialGradient(0, 0, 0, 0, 0, size);
  gradient.addColorStop(0, colour);
  gradient.addColorStop(1, 'transparent');
  ctx.save();
  ctx.globalAlpha *= strength;
  ctx.fillStyle = gradient;
  ctx.fillRect(-size, -size, size * 2, size * 2);
  ctx.restore();
}

function swimmer(ctx, bytes, t, heat, kind, phase, tilt) {
  const pulse = (0.5 + 0.5 * Math.sin(t * 2.3 + phase)) ** 2;
  const colour = 'hsl(' + (192 + kind * 100 + heat * 107) + ' 92% 63%)';
  ctx.save();
  ctx.rotate(tilt + 0.075 * Math.sin(t * 0.63 + phase));
  ctx.translate(0, -pulse * 0.23);
  halo(ctx, 2.55, colour, 0.4);
  ctx.save();
  ctx.scale(1.06 - pulse * 0.22, 0.96 + pulse * 0.21);

  // Give the thin shell a bright outer edge and show ribs through it.
  const glass = ctx.createRadialGradient(0, 0, 0.02, 0, 0, 1.08);
  glass.addColorStop(0, colour);
  glass.addColorStop(0.44, 'rgba(41,78,174,.16)');
  glass.addColorStop(0.75, 'rgba(90,154,226,.32)');
  glass.addColorStop(1, colour);
  ctx.fillStyle = glass;
  ctx.strokeStyle = colour;
  ctx.lineWidth = 0.021;
  ctx.beginPath();
  ctx.ellipse(0, 0, 1, 1, 0, Math.PI, turn);
  for (let i = 0; i < 10; i++) ctx.quadraticCurveTo(0.9 - i * 0.2, 0.09, 0.8 - i * 0.2, 0);
  ctx.closePath();
  ctx.fill();
  ctx.stroke();
  ctx.lineWidth = 0.011;
  for (let i = -3; i <= 3; i++) {
    const x = i * 0.26;
    ctx.beginPath();
    ctx.moveTo(0, -1);
    ctx.quadraticCurveTo(x, -0.83, x, 0);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(225,247,255,.79)';
  ctx.lineWidth = 0.027;
  ctx.beginPath();
  ctx.arc(0, 0, 0.97, 3.53, 4.24);
  ctx.stroke();
  ctx.beginPath();
  ctx.ellipse(0, 0, 0.96, 0.054, 0, 0, turn);
  ctx.stroke();
  ctx.restore();

  // Offset neighbouring strands by a few samples so they don't line up.
  const count = bytes.length / 4;
  for (let i = 0; i < 15; i++) {
    const length = 1.1 + 2.5 * Math.abs(Math.cos(11.2 * i + phase));
    const gradient = ctx.createLinearGradient(0, 0, 0, length);
    gradient.addColorStop(0, colour);
    gradient.addColorStop(0.6, 'rgba(101,186,255,.56)');
    gradient.addColorStop(1, 'transparent');
    ctx.strokeStyle = gradient;
    ctx.lineWidth = i % 4 === 0 ? 0.048 : 0.012;
    ctx.beginPath();
    for (let j = 0; j <= 30; j++) {
      const f = j / 30;
      const index = Math.floor((f * 0.75 + i * 0.016) * (count - 1));
      const wave = bytes[index * 4 + (i % 3)] / 255 - 0.62;
      const x =
        (i - 7) * (0.11 - 0.02 * pulse) * (1 - f * 0.52) +
        f * (wave * 1.7 + 0.19 * Math.sin(12 * f + i * 0.8 - t));
      ctx.lineTo(x, length * f);
    }
    ctx.stroke();
  }
  ctx.restore();
}

export function shoal(canvas) {
  const ctx = canvas.getContext('2d', { alpha: false });
  const light = pearl();
  return (bytes, t, heat) => {
    const height = canvas.height;
    const width = canvas.width / height;
    const scale = Math.min(1, 1.12 * width);
    ctx.setTransform(height, 0, 0, height, 0, 0);
    const fill = ctx.createLinearGradient(0, 0, 0, 1);
    fill.addColorStop(0, 'hsl(' + (190 + heat * 35) + ' 81% 40%)');
    fill.addColorStop(0.16, '#0c4266');
    fill.addColorStop(0.54, '#0a1c3f');
    fill.addColorStop(1, '#030822');
    ctx.fillStyle = fill;
    ctx.fillRect(0, 0, width, 1);
    ctx.save();
    ctx.globalCompositeOperation = 'lighter';
    for (let i = 0; i < 26; i++) {
      const x = width * (i / 26 - 0.1 + 0.021 * Math.sin(0.45 * t + i));
      const rays = ctx.createLinearGradient(0, 0, 0, 0.77);
      rays.addColorStop(
        0,
        'rgba(113,234,255,' + (0.08 + 0.056 * Math.sin(i * 13.1 + t * 0.31)) + ')',
      );
      rays.addColorStop(1, 'transparent');
      ctx.fillStyle = rays;
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x + 0.015 + 0.024 * Math.sin(i * 72), 0);
      ctx.lineTo(x + 0.34, 0.78);
      ctx.lineTo(x + 0.14, 0.78);
      ctx.fill();
    }
    function place(x, y, size, opacity, hue, phase, angle) {
      ctx.save();
      ctx.globalAlpha = opacity;
      ctx.translate(
        x * width + 0.012 * Math.sin(0.69 * t + phase),
        y + 0.023 * Math.cos(0.62 * t + phase),
      );
      ctx.scale(size * scale, size * scale);
      swimmer(ctx, bytes, t * 1.1, heat, hue, phase, angle);
      ctx.restore();
    }
    place(0.82, 0.2, 0.055, 0.44, 0.18, 2.5, -0.25);
    place(0.09, 0.74, 0.07, 0.45, 0.78, 4.4, 0.32);
    place(0.145, 0.33, 0.139, 0.92, 0, 1.35, 0.29);
    place(0.855, 0.56, 0.113, 0.86, 0.94, 3, -0.31);
    for (let i = 0; i < 135; i++) {
      const x = ((i * 0.3172) % 1) * width + 0.012 * Math.sin(i + t * 0.3);
      const y = 1 - ((i * 0.7342 + t * (0.011 + 0.003 * (i % 4))) % 1);
      const r = 0.004 + (0.012 * (i % 6)) / 5;
      ctx.globalAlpha = 0.4 + 0.31 * Math.cos(i + t);
      ctx.drawImage(light, x - r, y - r, r * 2, r * 2);
    }
    ctx.restore();
  };
}
