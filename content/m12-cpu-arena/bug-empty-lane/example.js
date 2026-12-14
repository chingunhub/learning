import { compareTrials } from './src/compare.js';

const first = [
  {seed: 7, lines: 5, end: 'limit'},
  {seed: 8, lines: 1, end: 'limit'},
  {seed: 9, lines: 6, end: 'limit'},
];
const other = [{seed: 9, lines: 10, end: 'limit'}];
const result = compareTrials(first, other);
console.log([result.pairs, result.meanDelta]);
