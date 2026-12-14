import { measure } from './src/features.js';

// Swap a gap under a roof for a gap in the open.
const grid = [
  [null, 'T', null],
  ['J', null, null],
  ['J', 'J', 'J'],
];
const features = measure(grid);
console.log(features);
console.assert(features?.holes === 1, 'Count the gaps under a roof', features?.holes);
