import { expect } from 'expect';
import * as subject from '../src/pixels.js';

test(
  'The first sample sits half a pixel in',
  () => {
    expect(subject.point(0, 0, 8, 4)).toEqual([-0.875, 0.375]);
    expect(subject.point(2, 4, 5, 9)).toEqual([0, 0]);
  },
  { hint: 'The outside edges are at zero and width, the centres half a unit in.' },
);

test(
  'A horizontal step measures as much as a vertical step',
  () => {
    for (const [w, h] of [
      [18, 7],
      [6, 15],
      [73, 64],
    ]) {
      const [x, y] = subject.point(1, 2, w, h);
      const [nextX, nextY] = subject.point(2, 3, w, h);
      expect(nextX - x).toBeCloseTo(1 / h, 8);
      expect(nextY - y).toBeCloseTo(-1 / h, 8);
      const opposite = subject.point(w - 2, h - 3, w, h);
      expect(opposite[0] + x).toBeCloseTo(0, 8);
      expect(opposite[1] + y).toBeCloseTo(0, 8);
    }
  },
  { hint: 'Use the height for both divisions.' },
);

test(
  'The inside is solid and the outside is clear',
  () => {
    for (const f of [0.01, 0.3, 2]) {
      expect(subject.ink(-10 * f, f)).toBe(1);
      expect(subject.ink(-f, f)).toBeCloseTo(1);
      expect(subject.ink(0, f)).toBeCloseTo(0.5, 7);
      expect(subject.ink(f, f)).toBeCloseTo(0);
      expect(subject.ink(10 * f, f)).toBe(0);
    }
  },
  { hint: 'Clamp the fraction before applying the curve.' },
);

test(
  'The edge eases smoothly as the feather grows',
  () => {
    for (const feather of [0.01, 0.56, 1, 5]) {
      for (const t of [0.08, 0.25, 0.75, 0.91]) {
        expect(subject.ink((1 - 2 * t) * feather, feather)).toBeCloseTo(t * t * (3 - 2 * t), 7);
      }
    }
  },
  { hint: 'The whole transition spans two feather widths.' },
);
