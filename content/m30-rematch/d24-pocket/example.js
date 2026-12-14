import { pocket } from './src/pocket.js';

// Three packed rows, bottom first. Remove the top lip.
const rows = [0b1111101111, 0b1111000111, 0b0000001000];
console.log(pocket(rows, 2));
rows[2] = 0;
console.log(pocket(rows, 2));
