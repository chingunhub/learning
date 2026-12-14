import { distance } from './src/bubble.js';

const a = distance(1, 0.1, 0.1);
const b = distance(8, 0.9, 0.9);
const c = distance(1, 0.9, 0.9);
const d = distance(8, 0.1, 0.1);
console.log([a > 0, b > 0, c > 0, d > 0]);
