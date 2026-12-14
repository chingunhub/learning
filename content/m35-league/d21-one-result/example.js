import { expected } from './src/rating.js';

// Swap both players and check the sum.
const left = expected(940, 1100);
const right = expected(1100, 940);
console.log(left, right, left + right);
