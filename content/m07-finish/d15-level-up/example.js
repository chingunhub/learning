import { levelFor, dropIntervalFor } from './src/levels.js';

// Try just below a threshold, then cross it.
for (const lines of [9, 10, 130]) {
  const level = levelFor(lines);
  console.log(lines, level, dropIntervalFor(level));
}
