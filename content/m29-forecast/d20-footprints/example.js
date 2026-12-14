import { drop } from './src/patterns.js';

// The bottom row has four gaps at its left edge.
const rows = [0b1111110000];
const pose = [0b0000001111];
console.log(drop(rows, pose));
console.log(rows);
