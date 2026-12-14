import { collides } from './src/collision.js';
import { createPiece } from './src/pieces.js';
import { createGrid } from './src/grid.js';

// Try a negative row, then a negative column.
const grid = createGrid();
const piece = createPiece('O');
piece.row = -1;
piece.col = 0;
console.log(collides(grid, piece));
piece.col = -1;
console.log(collides(grid, piece));
