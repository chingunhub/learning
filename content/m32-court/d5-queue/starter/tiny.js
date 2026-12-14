import { drawAvatar } from '@blockfall/art';
import { dropDistance } from './engine/collision.js';
import { pieceCells } from './engine/pieces.js';

export function icon(id, face, mood = 'focus') {
  const canvas = document.getElementById(id);
  drawAvatar(canvas.getContext('2d'), face, { mood, since: 0 }, 0.38, 1, true);
}

export function smallBoard(canvas, grid, piece) {
  const ctx = canvas.getContext('2d'),
    u = 24;
  ctx.fillStyle = '#0b1429';
  ctx.fillRect(0, 0, 240, 480);
  function chip(x, y, color, glow = false) {
    if (y < 0) return;
    ctx.beginPath();
    ctx.roundRect(x * u + 1, y * u + 1, 22, 22, 3);
    ctx.fillStyle = color ?? '#15233c';
    ctx.fill();
    if (glow) {
      ctx.lineWidth = 1.6;
      ctx.strokeStyle = 'white';
      ctx.stroke();
    }
    if (color) {
      ctx.fillStyle = 'rgba(255,255,255,.25)';
      ctx.fillRect(x * u + 4, y * u + 3, 16, 2);
    }
  }
  grid.forEach((line, y) => line.forEach((color, x) => chip(x, y, color)));
  if (piece) {
    const distance = dropDistance(grid, piece);
    ctx.save();
    ctx.globalAlpha = 0.36;
    for (const { col, row } of pieceCells(piece)) chip(col, row + distance, piece.color);
    ctx.restore();
    for (const { col, row } of pieceCells(piece)) chip(col, row, piece.color, true);
  }
}
