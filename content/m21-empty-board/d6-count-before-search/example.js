import { lengths } from './src/area.js';

// Six cells on a ten-wide floor. Move one up a row.
const grid = [
  new Array(10).fill(null),
  new Array(10).fill(null).fill('Z', 0, 6),
];
console.log(lengths(grid, 6));
