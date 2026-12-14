import { point } from '../src/pixels.js';
import { expect } from 'expect';

test(
  'Report · The circle becomes an egg',
  () => {
    const wide = point(6, 0, 9, 5);
    const square = point(4, 0, 5, 5);
    expect([wide, square]).toEqual([
      [0.4, 0.4],
      [0.4, 0.4],
    ]);
  },
  { hint: 'Try the same two-pixel step along each axis.' },
);
