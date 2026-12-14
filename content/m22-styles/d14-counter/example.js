import { inspect, GARBAGE } from './src/counter.js';

// Remove the cover. Does the target move too?
const grid = [
  [null, 'O', 'O', null],
  [GARBAGE, null, GARBAGE, GARBAGE],
  [GARBAGE, GARBAGE, null, GARBAGE],
];
console.log(inspect(grid));
grid[0][1] = null;
console.log(inspect(grid));
