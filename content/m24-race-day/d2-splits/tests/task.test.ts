import { expect } from 'expect';
import * as subject from '../src/splits.js';

test(
  'One clear can cross several checkpoints',
  () => {
    const tape = Object.freeze([{ lines: 2, ms: 1300 }]);
    const next = subject.record(tape, 2, 6, 3700, 2);
    expect(next).toEqual([
      { lines: 2, ms: 1300 },
      { lines: 4, ms: 3700 },
      { lines: 6, ms: 3700 },
    ]);
    expect(subject.record(next, 6, 7, 4000, 2)).not.toBe(next);
    expect(subject.record([], 9, 12, 5100)).toEqual([{ lines: 10, ms: 5100 }]);
  },
  {
    hint: 'Start at the first multiple strictly beyond before. Stop when the next multiple is greater than after.',
  },
);

test(
  'The recorder can be turned off',
  () => {
    const tape = [{ lines: 1, ms: 18 }];
    for (const stride of [0, -1]) {
      const result = subject.record(tape, 1, 5, 380, stride);
      expect(result).toEqual(tape);
      expect(result).not.toBe(tape);
    }
  },
  { hint: 'Check for a positive distance before starting the loop.' },
);

test(
  'Read the latest match even when other splits are missing',
  () => {
    const a = Object.freeze([
      { lines: 10, ms: 25000 },
      { lines: 20, ms: 43120 },
      { lines: 30, ms: 72000 },
    ]);
    const b = Object.freeze([
      { lines: 20, ms: 46000 },
      { lines: 40, ms: 90000 },
    ]);
    expect(subject.difference(a, b)).toBe(-2880);
    expect(subject.difference(b, a)).toBe(2880);
    expect(subject.difference(a, a)).toBe(0);
    expect(subject.difference([], b)).toBeNull();
    expect(subject.difference(a, [{ lines: 40, ms: 4 }])).toBeNull();
  },
  {
    hint: 'Compare lines before subtracting times. Scan the original arrays without reversing them in place.',
  },
);

test(
  'Report raw rates and safe initial values',
  () => {
    expect(subject.rates(5, 2, 0)).toEqual({ pps: 0, lpm: 0 });
    expect(subject.rates(5, 2, -20)).toEqual({ pps: 0, lpm: 0 });
    expect(subject.rates(5, 2, 3000).pps).toBeCloseTo(5 / 3, 8);
    expect(subject.rates(5, 2, 3000).lpm).toBe(40);
  },
  { hint: 'PPS uses seconds. LPM uses minutes. Both start from milliseconds.' },
);
