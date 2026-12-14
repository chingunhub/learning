import { makeBurst, sample } from './src/shards.js';

// Follow a single piece of the clear.
const note = {
  perfect: true,
  cells: [{ row: 19, col: 3, color: '#8ba3ff' }],
};
const pieces = makeBurst(note);
const first = pieces?.[0];
if (first) {
  console.log(sample(first, 100));
  console.log(sample(first, 300));
}
