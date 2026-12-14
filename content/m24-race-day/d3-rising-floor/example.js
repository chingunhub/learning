import { gaps, raise } from './src/garbage.js';

// The random source returns the same value twice.
const slots = gaps(2, () => 0.5);
const grid = Array.from({ length: 3 }, () => Array(10).fill(null));
grid[1][3] = 'L';
if (slots) console.log(slots, raise(grid, slots));
