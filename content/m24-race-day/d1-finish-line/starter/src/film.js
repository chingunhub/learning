// Supplied brush. Your surface function describes one sample between four centres.
// Reuse those samples across tiles, keeping a separate map of ready-coloured patches.
const size = 58;
const shapes = new Map();
const swatches = new Map();

function sampleMap(mask, bubble, light) {
  if (shapes.has(mask)) return shapes.get(mask);
  const map = [];
  const depth = (x, y) => bubble.distance(mask, x, y);
  for (let j = 0; j < size; j++) {
    for (let i = 0; i < size; i++) {
      const x = (i + 0.5) / size;
      const y = (j + 0.5) / size;
      const d = depth(x, y);
      if (d < -0.009) continue;
      // The gradient points into deeper glass. Reverse it to face out.
      const a = depth(x - 0.002, y) - depth(x + 0.002, y);
      const b = depth(x, y - 0.002) - depth(x, y + 0.002);
      const length = Math.hypot(a, b) || 1;
      const shine = light ? light.shade(d, a / length, b / length) : [0, 0, 0];
      // Blend chiefly in the neck. Keep the core close to its original pigment.
      const px = Math.max(0, Math.min(1, (x - 0.12) / 0.76));
      const py = Math.max(0, Math.min(1, (y - 0.12) / 0.76));
      const u = px * px * (3 - 2 * px);
      const v = py * py * (3 - 2 * py);
      // The soft inner band follows only the outside of the merged surface.
      // A per-cell highlight here would print a regular dot pattern inside it.
      const inner = Math.exp(-(((d - 0.235) * 11) ** 2));
      const facing = Math.max(0, (-0.6 * a - 0.8 * b) / length);
      const film = Math.exp(-(((d - 0.097) * 12) ** 2));
      const tint = light ? 1.13 + 0.13 * film - 0.23 * inner : 1;
      const weights = [(1 - u) * (1 - v), u * (1 - v), (1 - u) * v, u * v].map((w, n) =>
        mask & (1 << n) ? w : 0,
      );
      const sum = weights.reduce((s, w) => s + w, 0) || 1;
      const transmission = light ? 0.63 + 0.37 * Math.exp(-d * d * 36) + facing * film * 0.24 : 1;
      map.push({
        at: 4 * (j * size + i),
        weights: weights.map((w) => (w * tint) / sum),
        shine,
        alpha: Math.min(1, 0.5 + d * size) * Math.min(1, transmission),
      });
    }
  }
  shapes.set(mask, map);
  return map;
}

function patch(colors, mask, parts) {
  const key = colors.join('/');
  if (swatches.has(key)) return swatches.get(key);
  const img = document.createElement('canvas');
  img.width = img.height = size;
  const brush = img.getContext('2d');
  const rgb = colors.map((c) =>
    c
      ? c
          .slice(1)
          .match(/../g)
          .map((n) => parseInt(n, 16))
      : [0, 0, 0],
  );
  const image = brush.createImageData(size, size);
  for (const { at, weights, shine, alpha } of sampleMap(mask, parts.bubble, parts.light)) {
    for (let i = 0; i < 3; i++) {
      let value = 0;
      for (let j = 0; j < 4; j++) value += weights[j] * rgb[j][i];
      image.data[at + i] = value + 255 * shine[i];
    }
    image.data[at + 3] = 255 * alpha;
  }
  brush.putImageData(image, 0, 0);
  if (swatches.size === 320) swatches.delete(swatches.keys().next().value);
  swatches.set(key, img);
  return img;
}

export function surface(ctx, grid, parts, pulse) {
  ctx.save();
  ctx.scale(0.5, 0.5);
  const { corners, mask } = parts.links;
  for (let row = -1; row < grid.length; row++) {
    for (let col = -1; col < grid[0].length; col++) {
      const colors = corners(grid, row, col);
      const id = mask(colors);
      if (!id) continue;
      const image = patch(colors, id, parts);
      const x = size * (col + 0.5);
      const y = size * (row + 0.5);
      ctx.drawImage(image, x, y);
      if (pulse > 0) {
        ctx.save();
        ctx.globalCompositeOperation = 'lighter';
        ctx.globalAlpha = pulse * 0.64;
        ctx.drawImage(image, x, y);
        ctx.restore();
      }
    }
  }
  ctx.restore();
}
