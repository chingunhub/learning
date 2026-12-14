import { prove } from './src/chase.js';

// Bottom first. Which actual inputs prove this spin?
const rows = [0b1111101111, 0b1111000111, 0b0000001000];
const landing = prove(rows, 6, 2);
console.log(landing?.spin, landing?.moves);
