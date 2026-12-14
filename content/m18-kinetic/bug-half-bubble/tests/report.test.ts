import { distance } from '../src/bubble.js';
import { expect } from 'expect';

test(
  'Report · A bubble has a flat side',
  () => {
    const a = distance(1, 0.1, 0.1);
    const b = distance(8, 0.9, 0.9);
    const c = distance(1, 0.9, 0.9);
    const d = distance(8, 0.1, 0.1);
    expect([a > 0, b > 0, c > 0, d > 0]).toEqual([true, true, false, false]);
  },
  { hint: 'Use a patch with exactly one filled corner.' },
);
