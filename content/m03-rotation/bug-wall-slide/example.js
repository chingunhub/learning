import { createPiece } from './src/pieces.js';
import { createGrid } from './src/grid.js';
import { findKick } from './src/kicks.js';

const piece = createPiece('O');
piece.row = 6;
piece.col = -1;
const kicks = [[0, 0], [0, 1]];
const moved = findKick(createGrid(), piece, kicks);
console.log([moved?.row, moved?.col, piece.col]);
