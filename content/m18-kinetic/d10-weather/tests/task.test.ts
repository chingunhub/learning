import { expect } from 'expect';
import * as subject from '../src/sky.js';

test(
  'One strong run sets the target without double counting',
  () => {
    expect(subject.target(8, 0)).toBe(0.5);
    expect(subject.target(3, 24)).toBe(0.75);
    expect(subject.target(8, 8)).toBe(0.5);
    expect(subject.target(0, 0)).toBe(0);
  },
  { hint: 'Reuse pressure for each count then keep the larger fraction.' },
);

test(
  'Rising and cooling have different half-lives',
  () => {
    expect(subject.follow(0.2, 0.8, 400)).toBeCloseTo(0.5, 8);
    expect(subject.follow(0.8, 0.2, 900)).toBeCloseTo(0.5, 8);
    expect(subject.follow(0.8, 0.2, 1800)).toBeCloseTo(0.35, 8);
    expect(subject.follow(0.4, 0.8, -10)).toBe(0.4);
  },
  { hint: 'Choose 400 or 900 before computing the remaining fraction.' },
);

test(
  'Splitting a frame does not change the result',
  () => {
    for (const [current, goal] of [
      [0.1, 0.9],
      [0.93, 0.07],
    ]) {
      const half = subject.follow(current, goal, 15.25);
      expect(subject.follow(half, goal, 27)).toBeCloseTo(subject.follow(current, goal, 42.25), 9);
      expect(subject.follow(current, goal, 0)).toBe(current);
    }
  },
  { hint: 'Fractions raised to parts of the same exponent multiply together.' },
);

test(
  'Three layers have a distinct phase and lift together',
  () => {
    for (const layer of [0, 1, 2])
      for (const t of [0, 1.23, 4.5]) {
        const x = 0.76;
        const base =
          0.6 +
          0.08 * layer +
          0.12 * Math.sin(7 * x + t + layer) +
          0.045 * Math.sin(21 * x - 1.6 * t);
        expect(subject.ribbon(x, t, 0.73, layer)).toBeCloseTo(base - 0.16 * 0.73, 7);
      }
  },
  { hint: 'Use seconds here. The heat term lifts the wave after the sines.' },
);
