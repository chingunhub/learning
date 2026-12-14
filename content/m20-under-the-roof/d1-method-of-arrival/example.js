import { trace } from './src/evidence.js';
import { scene } from './cpu/scenarios.js';

// Compare a turn on the floor with a turn high in the air.
const { grid, piece } = scene(1);
const turn = ['cw', 'drop'];
console.log(trace(grid, piece, turn));
piece.row = 18;
console.log(trace(grid, piece, turn));
