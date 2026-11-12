import { dropDistance } from './collision.js';
import { BACKGROUND, CELL, COLS, EMPTY, GAP, GHOST_ALPHA, ROWS } from './config.js';
import { pieceCells } from './pieces.js';

// Paint one cell of the well in the given colour.
export function drawCell(ctx, col, row, color) {
  ctx.fillStyle = color;
  // The column gives x and the row gives y. The gap comes off both sides, so the size shrinks by two gaps.
  ctx.fillRect(col * CELL + GAP, row * CELL + GAP, CELL - GAP * 2, CELL - GAP * 2);
}

// Paint the whole well: the background first, then every cell.
export function drawGrid(ctx, grid) {
  ctx.fillStyle = BACKGROUND;
  ctx.fillRect(0, 0, COLS * CELL, ROWS * CELL);
  for (let row = 0; row < ROWS; row++) {
    for (let col = 0; col < COLS; col++) {
      drawCell(ctx, col, row, grid[row][col] ?? EMPTY);
    }
  }
}

// Paint the piece in play, on top of whatever is already there.
export function drawPiece(ctx, piece) {
  for (const { row, col } of pieceCells(piece)) {
    drawCell(ctx, col, row, piece.color);
  }
}

// Paint a faint copy of the piece where it would land.
export function drawGhost(ctx, grid, piece) {
  const ghost = { ...piece, row: piece.row + dropDistance(grid, piece) };
  ctx.globalAlpha = GHOST_ALPHA;
  drawPiece(ctx, ghost);
  // Put the setting back, or everything drawn after this would be faint too.
  ctx.globalAlpha = 1;
}
