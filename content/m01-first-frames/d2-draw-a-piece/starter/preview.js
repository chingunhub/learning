// The page behind the live preview. Supplied and read-only.
// It draws your well, then your piece, and lets you switch pieces and nudge them around.
import { createStage } from '@blockfall/stage';
import { CELL, COLS, ROWS } from './src/config.js';
import { createGrid } from './src/grid.js';
import * as pieces from './src/pieces.js';
import * as render from './src/render.js';

const stage = createStage({ width: COLS * CELL, height: ROWS * CELL });
const { ctx } = stage;
const grid = createGrid();
const TYPES = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];

let type = 'T';
let piece = pieces.createPiece(type);

// The first thing that isn't ready yet, in the order the brief asks for it.
function problem() {
  const shape = pieces.SHAPES?.[type];
  if (!Array.isArray(shape) || shape.length === 0) return `SHAPES.${type} is still empty.\nWrite its matrix in src/pieces.js.`;
  if (!piece) return 'createPiece() returned nothing yet.';
  if (!Array.isArray(piece.shape) || !Number.isFinite(piece.row) || !Number.isFinite(piece.col))
    return 'createPiece() should return an object with shape, color, row and col.';
  if (!Array.isArray(pieces.pieceCells(piece))) return 'pieceCells() returned nothing yet.';
  if (typeof render.drawPiece !== 'function') return 'Add drawPiece(ctx, piece) to src/render.js, and export it.';
  return '';
}

function paint() {
  render.drawGrid(ctx, grid);
  const trouble = problem();
  stage.say(trouble);
  if (!piece || !Array.isArray(piece.shape) || !Number.isFinite(piece.row)) return stage.status('');

  if (!trouble) render.drawPiece(ctx, piece);

  // The piece's box, so you can see where row and col put it.
  const size = piece.shape.length * CELL;
  ctx.save();
  ctx.strokeStyle = 'rgba(232, 236, 245, 0.7)';
  ctx.setLineDash([5, 4]);
  ctx.strokeRect(piece.col * CELL + 0.5, piece.row * CELL + 0.5, size - 1, size - 1);
  ctx.restore();

  const cells = trouble ? [] : pieces.pieceCells(piece);
  stage.status(
    `${piece.type ?? type}   row: ${piece.row}   col: ${piece.col}\n` +
      (cells.length ? 'cells: ' + cells.map((c) => `(${c.row}, ${c.col})`).join(' ') : ''),
  );
}

const buttons = TYPES.map((letter) =>
  stage.button(letter, () => {
    type = letter;
    piece = pieces.createPiece(type);
    for (const b of buttons) b.classList.toggle('on', b.textContent === type);
    paint();
  }),
);
buttons[TYPES.indexOf(type)].classList.add('on');

// Moving is only a change to row and col. Nothing stops the piece at the walls yet: that's drill 4.
function nudge(rows, cols) {
  if (!piece) return;
  piece.row += rows;
  piece.col += cols;
  paint();
}
stage.button('←', () => nudge(0, -1));
stage.button('→', () => nudge(0, 1));
stage.button('↑', () => nudge(-1, 0));
stage.button('↓', () => nudge(1, 0));
stage.onKey((event) => {
  if (event.key === 'ArrowLeft') nudge(0, -1);
  if (event.key === 'ArrowRight') nudge(0, 1);
  if (event.key === 'ArrowUp') nudge(-1, 0);
  if (event.key === 'ArrowDown') nudge(1, 0);
});

paint();
