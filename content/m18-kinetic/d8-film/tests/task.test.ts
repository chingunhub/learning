import { expect } from 'expect';
import * as subject from '../src/bubble.js';

test(
  'An empty patch is outside and a full one is inside',
  () => {
    expect(subject.distance(0, 0.2, 0.7)).toBe(-1);
    expect(subject.distance(15, 0.8, 0.3)).toBe(0.5);
  },
  { hint: 'No curved edges remain in the all-empty and all-full cases.' },
);

test(
  'Single bubbles reach the correct centre and share one radius',
  () => {
    for (const [bit, x, y] of [
      [1, 0, 0],
      [2, 1, 0],
      [4, 0, 1],
      [8, 1, 1],
    ]) {
      expect(subject.distance(bit, x, y)).toBeCloseTo(0.495, 6);
      expect(subject.distance(bit, 0.15, 0.32)).toBeCloseTo(
        0.495 - Math.hypot(0.15 - x, 0.32 - y),
        6,
      );
    }
  },
  { hint: 'Mirror one coordinate or both for each other corner.' },
);

test(
  'Diagonals preserve a real gap between the two quarters',
  () => {
    for (const m of [6, 9]) {
      expect(subject.distance(m, 0.5, 0.5)).toBeLessThan(0);
      for (const x of [0.07, 0.97])
        for (const y of [0.1, 0.88]) {
          const corner = (x > 0.5 ? 2 : 1) * (y > 0.5 ? 4 : 1);
          expect(subject.distance(m, x, y) > 0).toBe(Boolean(m & corner));
        }
    }
  },
  {
    hint: 'The second corner of a diagonal is opposite the first. Use the larger of the two depths.',
  },
);

test(
  'A joined edge curves at its midpoint on all four sides',
  () => {
    for (const x of [0, 0.35, 0.5, 0.9, 1]) {
      const h = 0.495 - 0.094 * Math.sin(x * Math.PI) ** 4;
      for (const [m, a, b] of [
        [3, x, 0.2],
        [12, x, 0.8],
        [5, 0.2, x],
        [10, 0.8, x],
      ]) {
        expect(subject.distance(m, a, b)).toBeCloseTo(h - 0.2, 6);
      }
    }
  },
  { hint: 'For vertical joins, use y along the edge and x into the surface.' },
);

test(
  'Three corners round off the one missing quadrant',
  () => {
    for (const [m, x, y] of [
      [7, 0.9, 0.8],
      [11, 0.1, 0.8],
      [13, 0.9, 0.2],
      [14, 0.1, 0.2],
    ]) {
      expect(subject.distance(m, x, y)).toBeCloseTo(-0.235, 6);
      expect(subject.distance(m, 0.5, 0.5)).toBeCloseTo(Math.hypot(0.23, 0.23) - 0.235, 6);
      expect(subject.distance(m, 1 - x, 1 - y)).toBeGreaterThan(0);
    }
  },
  {
    hint: 'Work out which of the weights 1, 2, 4 and 8 is missing. Fold that corner onto the lower right.',
  },
);
