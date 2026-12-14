import { createGrid } from './src/grid.js';
import { findKick } from './src/kicks.js';
import { createPiece } from './src/pieces.js';

// Test the same piece against three candidates.
const piece = createPiece('O');
piece.col = -1;
const grid = createGrid();
const kicks = [[0, 0], [0, 1], [0, 2]];
const result = findKick(grid, piece, kicks);
console.log(result?.col, piece.col);
