import { expect } from 'expect';
import { compareTrials } from '../src/compare.js';

const run = (seed, lines, end = 'limit') => ({ seed, lines, end, placed: 12 });
test(
  'join by seed even when the challenger finishes in reverse order',
  () => {
    const a = [run(7, 2), run(3, 9), run(11, 0)];
    const b = [run(11, 0), run(3, 8), run(7, 6)];
    const r = compareTrials(a, b);
    expect(r.pairs).toEqual([
      { seed: 7, delta: 4 },
      { seed: 3, delta: -1 },
      { seed: 11, delta: 0 },
    ]);
    expect([r.wins, r.draws, r.losses]).toEqual([1, 1, 1]);
    expect(r.meanDelta).toBe(1);
    expect(r.worst).toEqual({ seed: 3, delta: -1 });
  },
  { hint: 'Index the challenger by seed and iterate the baseline in its original order.' },
);

test(
  'unmatched seeds and interrupted runs do not enter the denominator',
  () => {
    const a = [run(4, 0), run(5, 6), run(6, 99, 'invalid'), run(8, 1), run(9, 0)];
    const b = [run(5, 3), run(6, 9), run(7, 9), run(8, 2, 'no-plan'), run(9, 1)];
    const r = compareTrials(a, b);
    expect(r.pairs).toEqual([
      { seed: 5, delta: -3 },
      { seed: 9, delta: 1 },
    ]);
    expect(r.meanDelta).toBe(-1);
  },
  { hint: 'Both members need a matching seed and a normal limit or top-out ending.' },
);

test(
  'survival regressions are counted even when their line score improves',
  () => {
    const a = [run(1, 1), run(2, 2, 'top-out'), run(3, 3)];
    const b = [run(1, 4, 'top-out'), run(2, 1, 'top-out'), run(3, 2, 'top-out')];
    const r = compareTrials(a, b);
    expect(r.newTopOuts).toEqual([1, 3]);
    expect(r.worst).toEqual({ seed: 2, delta: -1 });
  },
  { hint: 'Track a new top-out when the old run reached its limit and the revised one topped out.' },
);

test(
  'zero matched pairs has no mean or worst seed',
  () => {
    expect(compareTrials([run(0, 2)], [run(8, 7)])).toEqual({
      pairs: [],
      wins: 0,
      draws: 0,
      losses: 0,
      meanDelta: null,
      worst: null,
      newTopOuts: [],
    });
  },
  { hint: 'With no pairs, zero improvement and missing data must remain distinguishable.' },
);

test(
  'fractional positive differences and worst-case ties keep their meaning',
  () => {
    const a = Object.freeze([run(17, 0), run(5, 0), run(9, 0)]);
    const r = compareTrials(a, [run(5, 1), run(9, 3), run(17, 1)]);
    expect(r.meanDelta).toBeCloseTo(5 / 3);
    expect(r.worst).toEqual({ seed: 17, delta: 1 });
  },
  { hint: 'Worst means the smallest signed delta, including when all deltas are positive.' },
);
