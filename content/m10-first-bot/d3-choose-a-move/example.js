import { rankMoves } from './src/rank.js';
import { createPiece } from './engine/pieces.js';

// Two choices, one row ready to go.
const grid = Array.from({ length: 4 }, () => Array(10).fill(null));
grid[3].fill('T', 2);
const piece = createPiece('O');
const options = [0, 2].map(col => ({ piece: { ...piece, col } }));
const order = rankMoves(grid, options);
console.log(order?.map(m => [m.piece.col, m.value]));
