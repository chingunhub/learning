import { shape } from './src/packing.js';

// Four bits packed against the wall. Swap the two layers.
const rows = [0b0000000111, 0b0000000001];
const flat = shape(rows, 2, null);
const hole = shape(rows.reverse(), 2, null);
console.log(flat, hole);
