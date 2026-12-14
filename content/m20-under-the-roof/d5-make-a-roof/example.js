import { windows } from './src/setups.js';

// The last row has enough space for a horizontal I.
const grid = [
  new Array(10).fill(null),
  new Array(10).fill('S').fill(null, 0, 3),
  new Array(10).fill('J').fill(null, 0, 4),
];
console.log(windows(grid));
