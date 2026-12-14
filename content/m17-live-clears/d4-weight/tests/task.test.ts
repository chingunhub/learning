import { expect } from 'expect';
import * as subject from '../src/impact.js';

test(
  'Impact grows with distance and stops at eight pixels',
  () => {
    expect([-3, 0, 4, 8, 16, 30].map(subject.strength)).toEqual([2, 2, 3.5, 5, 8, 8]);
  },
  { hint: 'The six-pixel range begins at two, even if the piece was already touching.' },
);

test(
  'The first swing travels down and a smaller one comes back up',
  () => {
    expect(subject.offset(16, 50)).toBeCloseTo(8 * Math.exp(-50 / 95), 6);
    expect(subject.offset(16, 150)).toBeCloseTo(-8 * Math.exp(-150 / 95), 6);
    expect(subject.offset(8, 100)).toBeCloseTo(0, 6);
  },
  { hint: 'Use Math.PI for the half-turn and a negative exponent for decay.' },
);

test(
  'Scrubbing and replaying produces the same samples',
  () => {
    for (const t of [301, 13, 48.25, 175, 13]) {
      expect(subject.offset(4, t, false)).toBeCloseTo(
        3.5 * Math.sin((t * Math.PI) / 100) * Math.exp(-t / 95),
        7,
      );
    }
  },
  { hint: 'Compute each position from age alone. Keep fractional milliseconds.' },
);

test(
  'Reduced motion and expired effects leave no displacement',
  () => {
    expect(subject.offset(9, 50, true)).toBe(0);
    for (const t of [-50, 400, 460]) expect(subject.offset(9, t)).toBe(0);
  },
  { hint: 'Handle these cases before calculating the curve.' },
);
