import * as rules from './src/collision.js';
import { createPiece } from './src/pieces.js';
import { createGrid } from './src/grid.js';

// Try removing one of the three blocks.
const piece = createPiece('O');
piece.row = 18;
piece.col = 4;
const grid = createGrid();
grid[18][3] = 'L';
grid[17][4] = 'T';
grid[18][6] = 'J';
if (rules.isWedged) console.log(rules.isWedged(grid, piece));
else console.log('Export isWedged to inspect the three neighbours.');
