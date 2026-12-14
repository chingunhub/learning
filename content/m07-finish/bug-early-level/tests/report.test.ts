import { levelFor } from '../src/levels.js';
import { expect } from 'expect';

test(
  'Report · Halfway to a new level',
  () => {
    const readings = [];
    for (const lines of [4, 5, 9, 10, 11]) {
      readings.push(levelFor(lines));
    }
    expect(readings).toEqual([1, 1, 1, 2, 2]);
  },
  { hint: 'A level counts completed groups.' },
);
