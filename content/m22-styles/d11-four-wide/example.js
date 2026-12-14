import { lanes } from './src/lanes.js';
import { boardFrom } from './cpu/scenarios.js';

// Remove a block in the left wall. Can we still count all three rows?
const grid = boardFrom(['######....', '######....', '#########.']).slice(-3);
console.log(lanes(grid));
grid[1][2] = null;
console.log(lanes(grid));
