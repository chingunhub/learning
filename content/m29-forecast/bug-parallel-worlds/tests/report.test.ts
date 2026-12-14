import { drop } from '../src/patterns.js';
import { expect } from 'expect';

test(
  'Report · One imaginary drop affects the next',
  () => {
    const rows = [];
    const left = drop(rows, [3, 3]);
    const right = drop(rows, [768, 768]);
    expect([rows, left.rows, right.rows]).toEqual([[], [3, 3], [768, 768]]);
  },
  { hint: 'Compare the parent after only the first call.' },
);
