import { compareTrials } from './src/compare.js';

// Reverse the second list. Which pairs survive?
const one = { seed: 1, lines: 4, end: 'limit' };
const two = { seed: 2, lines: 5, end: 'limit' };
const other = [
  { ...two, lines: 3, end: 'top-out' },
  { ...one, lines: 7 },
];
const report = compareTrials([one, two], other);
console.log(report?.meanDelta, report?.newTopOuts);
