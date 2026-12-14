import { arrivals } from './src/arrivals.js';
import { scene } from './cpu/scenarios.js';

// Start in the square's final slot. How many endings remain?
const { grid, piece } = scene(1);
piece.row = 18;
const exits = arrivals(grid, piece);
console.log(exits?.map(m => m.moves));
