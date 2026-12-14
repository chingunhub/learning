import { simulateDrop } from './src/simulate.js';
import { createPiece } from './engine/pieces.js';

// Try the square in column 0 instead of column 1.
const grid = Array.from({ length: 4 }, () => Array(10).fill(null));
grid[3][0] = 'S';
const piece = createPiece('O');
piece.col = 1;
const result = simulateDrop(grid, piece);
console.log(piece.row, result?.piece.row);
