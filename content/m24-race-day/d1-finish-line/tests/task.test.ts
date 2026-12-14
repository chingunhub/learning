import { expect } from 'expect';
import * as subject from '../src/goals.js';

test(
  'Each race has just the rule it needs',
  () => {
    expect(subject.goals).toEqual({
      sprint: { lines: 40 },
      blitz: { ms: 120000 },
      marathon: { lines: 150 },
      free: {},
    });
  },
  { hint: 'Use ms for time and lines for a row target. Free play has neither.' },
);

test(
  'A last clear wins, including an overshoot and a blocked spawn',
  () => {
    const race = Object.freeze({ lines: 12 });
    const run = Object.freeze({ lines: 13, ms: 92000, score: 7000, over: true });
    expect(subject.finish(race, run)).toBe('goal');
    expect(subject.finish({ lines: 13 }, run)).toBe('goal');
    expect(subject.finish({ lines: 14 }, run)).toBe('out');
    expect(subject.finish({}, run)).toBe('out');
  },
  { hint: 'The goal check has priority over game over. Read the target from the rule.' },
);

test(
  'Blitz stops exactly at the deadline and free play ignores the clock',
  () => {
    const rule = { ms: 120000 };
    expect(subject.finish(rule, { ms: 119999 })).toBeNull();
    expect(subject.finish(rule, { ms: 120000 })).toBe('time');
    expect(subject.finish(rule, { ms: 120100, over: true })).toBe('time');
    expect(subject.finish({}, { ms: 5000000, lines: 250 })).toBeNull();
  },
  { hint: 'Use a greater-than-or-equal comparison for both kinds of finish.' },
);

test(
  'Never overfill a meter',
  () => {
    expect(subject.progress({ lines: 40 }, { lines: 16 })).toBeCloseTo(0.4);
    expect(subject.progress({ lines: 40 }, { lines: 41 })).toBe(1);
    expect(subject.progress({ ms: 60000 }, { ms: 15000 })).toBe(0.25);
    expect(subject.progress({ ms: 500 }, { ms: -1 })).toBe(0);
    expect(subject.progress({}, { ms: 80000, lines: 20 })).toBe(0);
  },
  { hint: 'Return a number in [0,1], even for a rehearsal starting before zero.' },
);
