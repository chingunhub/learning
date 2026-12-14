import { measure } from '../src/features.js';
import { expect } from 'expect';

test(
  'Report · A bot that hates the left wall',
  () => {
    const steps = [
      [null, null, 'T'],
      [null, 'T', 'T'],
    ];
    const mirror = steps.map((row) => [...row].reverse());
    const a = measure(steps);
    const b = measure(mirror);
    expect([a.bumpiness, b.bumpiness]).toEqual([2, 2]);
  },
  { hint: 'Look at the first pair of neighbouring columns.' },
);
