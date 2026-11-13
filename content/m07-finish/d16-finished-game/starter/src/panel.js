// The side panel: hold, the next five pieces, and the numbers. Supplied and read-only.
// It only reads the game. Have a look: there is nothing in it you couldn't write now.
import { BACKGROUND, CELL, COLORS, COLS, EMPTY, ROWS } from './config.js';
import { SHAPES } from './pieces.js';

export const PANEL_WIDTH = 132;
const LEFT = COLS * CELL; // the panel starts where the well ends
const MINI = 18; // pixels per cell of a small piece

// One small piece, centred in the panel.
function drawMini(ctx, type, top, dim) {
  const shape = SHAPES[type];
  if (!Array.isArray(shape)) return;
  const rows = shape.filter((row) => row.some(Boolean)); // leave out the empty rows of the box
  const x = LEFT + (PANEL_WIDTH - shape.length * MINI) / 2;
  ctx.globalAlpha = dim ? 0.35 : 1;
  ctx.fillStyle = COLORS[type];
  rows.forEach((row, r) => {
    row.forEach((cell, c) => {
      if (cell) ctx.fillRect(x + c * MINI + 1, top + r * MINI + 1, MINI - 2, MINI - 2);
    });
  });
  ctx.globalAlpha = 1;
}

function label(ctx, text, y) {
  ctx.fillStyle = '#9fb0d0';
  ctx.font = '600 11px system-ui, sans-serif';
  ctx.textAlign = 'center';
  ctx.fillText(text.toUpperCase(), LEFT + PANEL_WIDTH / 2, y);
}

// `best` is optional: { score, lines } from src/best.js, once you have written it.
export function drawPanel(ctx, game, best) {
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(LEFT, 0, PANEL_WIDTH, ROWS * CELL);
  ctx.fillStyle = EMPTY;
  ctx.fillRect(LEFT + 8, 8, PANEL_WIDTH - 16, ROWS * CELL - 16);

  label(ctx, 'Hold', 30);
  if (game.hold) drawMini(ctx, game.hold, 42, !game.canHold);

  label(ctx, 'Next', 126);
  game.queue.slice(0, 5).forEach((type, i) => drawMini(ctx, type, 140 + i * 58));

  label(ctx, 'Score', 470);
  ctx.fillStyle = '#e8ecf5';
  ctx.font = '600 20px system-ui, sans-serif';
  ctx.fillText(String(game.score), LEFT + PANEL_WIDTH / 2, 496);
  label(ctx, `Lines ${game.lines}`, 530);
  label(ctx, `Level ${game.level}`, 552);
  if (best && Number.isFinite(best.score)) label(ctx, `Best ${best.score}`, 578);
}
