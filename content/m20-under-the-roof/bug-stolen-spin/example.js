import { trace } from './src/evidence.js';
import { createPiece } from './engine/pieces.js';
import { boardFrom } from './cpu/scenarios.js';

const grid = boardFrom(['###..#####', '####.#####']);
const piece = createPiece('S');
const high = trace(grid, piece, ['left', 'cw', 'drop']);
const low = trace(grid, { ...piece, row: 17 }, ['cw', 'drop']);
console.log([high.spin, low.spin]);
