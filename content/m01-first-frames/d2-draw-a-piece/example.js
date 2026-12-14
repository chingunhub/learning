import { createPiece, pieceCells } from './src/pieces.js';
import * as render from './src/render.js';

// Predict the four coordinates, then try 'L'.
const piece = createPiece('T');
if (piece) {
  piece.row = 2;
  piece.col = 1;
  const blocks = pieceCells(piece);
  console.log(blocks);

  // Walk through your four drawing calls when drawPiece is ready.
  const ctx = document.querySelector('canvas').getContext('2d');
  if (blocks && render.drawPiece) render.drawPiece(ctx, piece);
}
