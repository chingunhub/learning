import { distance } from './src/bubble.js';

// Test the middle of the film and its edge.
for (const y of [0.1, 0.42, 0.8]) {
  console.log(y, distance(3, 0.5, y));
}
