import { drop } from './src/patterns.js';

const rows = [];
const left = drop(rows, [3, 3]);
const right = drop(rows, [768, 768]);
console.log([rows, left.rows, right.rows]);
