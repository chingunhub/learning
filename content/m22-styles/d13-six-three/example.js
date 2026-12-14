import { shaftValue } from './src/speed.js';

// Fill in the seventh column while everything else stays level.
const heights = [3, 3, 3, 3, 3, 3, 0, 3, 3, 3];
const move = { stats: { holes: 0, heights }, moves: ['drop'], cleared: 0 };
console.log(shaftValue(move));
heights[6] = 2;
console.log(shaftValue(move));
