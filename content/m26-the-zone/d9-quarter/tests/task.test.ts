import { expect } from 'expect';
import * as subject from '../src/charge.js';

test(
  'Charge stops at four quarters',
  () => {
    const start = Object.freeze(subject.emptyZone(3));
    expect(subject.earn(start, 2).charge).toBe(5);
    expect(subject.earn(start, 25).charge).toBe(24);
    expect(subject.activate(start, 500)).toEqual(start);
    expect(subject.emptyZone().bank).not.toBe(subject.emptyZone().bank);
  },
  { hint: 'Add lines to the old charge without mutating the old meter.' },
);

test(
  'Buy whole quarters and keep the change',
  () => {
    for (let n = 6; n <= 24; n++) {
      const z = Object.freeze(subject.emptyZone(n));
      const live = subject.activate(z, 8300);
      expect(live).toEqual({
        ...z,
        charge: n % 6,
        quarters: Math.floor(n / 6),
        until: 8300 + 5000 * Math.floor(n / 6),
      });
    }
  },
  { hint: 'Use whole line groups. A full meter buys 20000 ms.' },
);

test(
  "An active clock can't extend or refill itself",
  () => {
    const z = Object.freeze({ ...subject.emptyZone(2), quarters: 3, until: 17000, power: 7 });
    expect(subject.earn(z, 12)).toEqual(z);
    expect(subject.activate(z, 500)).toEqual(z);
    expect(subject.earn(z, 1).power).toBe(7);
  },
  { hint: 'The current activation is still spending the last credit. Check quarters first.' },
);

test(
  'The final millisecond belongs to the deadline',
  () => {
    const z = { ...subject.emptyZone(), quarters: 1, until: 7111 };
    expect(subject.timeLeft(z, 7110)).toBe(1);
    expect(subject.timeLeft(z, 7111)).toBe(0);
    expect(subject.timeLeft(z, 7200)).toBe(0);
    expect(subject.timeLeft({ ...z, quarters: 0 }, 500)).toBe(0);
  },
  { hint: 'Never return a negative number. An inactive clock has no remaining time.' },
);
