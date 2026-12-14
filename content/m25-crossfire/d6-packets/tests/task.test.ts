import { expect } from 'expect';
import * as subject from '../src/packets.js';
const a = Object.freeze({ from: 'Ada', lines: 3, gap: 2, at: 750 });
const b = Object.freeze({ from: 'Bo', lines: 4, gap: 8, at: 1200 });
const front = Object.freeze([a, b]);

test(
  'Count lines and cut through a packet still in flight',
  () => {
    expect(subject.waiting([])).toBe(0);
    expect(subject.waiting(front)).toBe(7);
    expect(subject.cancel(front, 5)).toEqual({
      pending: [{ ...b, lines: 2 }],
      outgoing: 0,
      cancelled: 5,
    });
    expect(subject.cancel(front, 10)).toEqual({ pending: [], outgoing: 3, cancelled: 7 });
  },
  { hint: 'When processing a partial packet keep all its other fields.' },
);

test(
  'The first due millisecond counts',
  () => {
    expect(subject.collect(front, 749)).toEqual({ pending: front, holes: [] });
    expect(subject.collect(front, 750)).toEqual({ pending: [b], holes: [2, 2, 2] });
    expect(subject.collect(front, 1200)).toEqual({
      pending: [{ ...b, lines: 1 }],
      holes: [2, 2, 2, 8, 8, 8],
    });
    expect(subject.collect(front, 1200, 0)).toEqual({ pending: front, holes: [] });
  },
  { hint: 'Stop at the first future packet or when you have six rows by default.' },
);

test(
  'Even untouched packets must be independent copies',
  () => {
    for (const q of [subject.cancel(front, 0).pending, subject.collect(front, 5).pending]) {
      expect(q).toEqual(front);
      expect(q).not.toBe(front);
      expect(q[0]).not.toBe(a);
      expect(q[1]).not.toBe(b);
    }
  },
  { hint: 'Spread every packet so the next step can edit its own copy.' },
);

test(
  'No rows appear or disappear as attack and cap change',
  () => {
    for (let power = 0; power <= 11; power++) {
      for (let cap = 0; cap <= 9; cap++) {
        const cut = subject.cancel(front, power);
        const rise = subject.collect(cut.pending, 2200, cap);
        expect(cut.cancelled + cut.outgoing).toBe(power);
        expect(rise.holes.length + cut.cancelled + subject.waiting(rise.pending)).toBe(7);
        expect(rise.holes).toEqual([2, 2, 2, 8, 8, 8, 8].slice(power, power + cap));
      }
    }
  },
  {
    hint: 'Track a total for power and another for incoming rows. Each cancelled row consumes one of each.',
  },
);
