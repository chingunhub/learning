import * as points from './src/score.js';

// Which clears qualify? What about a spin with no clear?
if (points.isDifficult) {
  for (const [rows, spin] of [[4, false], [2, true], [0, true]]) {
    console.log(rows, spin, points.isDifficult(rows, spin));
  }
} else console.log('Export isDifficult to try three landings.');
