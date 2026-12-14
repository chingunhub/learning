import { levelFor } from './src/levels.js';

const readings = [];
for (const lines of [4, 5, 9, 10, 11]) {
  readings.push(levelFor(lines));
}
console.log(readings);
