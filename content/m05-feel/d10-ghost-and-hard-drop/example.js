import { createGrid } from './src/grid.js';
import { createPiece } from './src/pieces.js';
import * as rules from './src/collision.js';

// The floor is close. Add a block at [19][0] and compare.
const grid = createGrid();
const piece = createPiece('O');
piece.col = 0;
piece.row = 16;
if (rules.dropDistance) {
  const distance = rules.dropDistance(grid, piece);
  console.log(distance, piece.row);
} else {
  console.log('Define dropDistance in collision.js to test the landing.');
}
