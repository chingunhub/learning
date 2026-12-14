import { reachableDrops } from './src/search.js';
import { createPiece } from './engine/pieces.js';

// A narrow chamber. Which inputs lead to the same finish?
const grid = Array.from({ length: 2 }, () => Array(10).fill('J'));
for (const row of grid) row.fill(null, 4, 7);
const piece = createPiece('O');
const landings = reachableDrops(grid, piece);
console.log(landings?.map(m => m.moves));
