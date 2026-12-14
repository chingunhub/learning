import { expect } from 'expect';
import * as subject from '../src/motif.js';
const base = Object.freeze({
  rows: 0,
  combo: 0,
  chain: 0,
  broke: 0,
  lost: 0,
  perfect: false,
  spin: 'none',
});
const phrase = (over) =>
  subject
    .score({ ...base, ...over })
    .slice(1)
    .map((n) => Math.round(12 * Math.log2(n.hz / 330)));

test(
  'Pitch doubles over twelve steps and preserves intermediate fractions',
  () => {
    expect(subject.pitch(12)).toBeCloseTo(660, 7);
    expect(subject.pitch(-12)).toBeCloseTo(165, 7);
    expect(subject.pitch(7)).toBeCloseTo(330 * 2 ** (7 / 12), 7);
  },
  { hint: 'Use steps divided by 12 as the entire exponent.' },
);

test(
  'A plain lock is a short contact. Clearing gives it one extra pitch',
  () => {
    expect(subject.score(base)).toEqual([{ at: 0, hz: 110, ms: 70, peak: 0.06, type: 'triangle' }]);
    for (let i = 0; i < 7; i++)
      expect(phrase({ rows: 1, combo: i + 1 })).toEqual([[0, 2, 4, 7, 9, 0, 2][i]]);
  },
  { hint: 'A combo of 1 starts at scale index 0. Wrap the index.' },
);

test(
  'Overlapping achievements choose one recognisable figure',
  () => {
    expect(phrase({ perfect: true, spin: 'full', rows: 4, broke: 6 })).toEqual([0, 4, 7, 12, 16]);
    expect(phrase({ spin: 'mini', rows: 1, combo: 3 })).toEqual([4, 7, 12]);
    expect(phrase({ rows: 4, combo: 5 })).toEqual([0, 7, 12]);
    expect(phrase({ lost: 3 })).toEqual([4, 0, -5]);
    expect(phrase({ lost: 2 })).toEqual([]);
  },
  { hint: 'Stop choosing as soon as a higher-priority figure matches.' },
);

test(
  'The longer loss controls the tail and level of each sine',
  () => {
    const note = Object.freeze({ ...base, broke: 2, lost: 8 });
    const hits = subject.score(note);
    expect(hits).not.toBe(subject.score(note));
    expect(hits).toHaveLength(4);
    hits.slice(1).forEach((n, i) => {
      expect(n.at).toBe(24 + 64 * i);
      expect(n.ms).toBeCloseTo(220);
      expect(n.peak).toBeCloseTo(0.0575, 6);
      expect(n.type).toBe('sine');
    });
  },
  {
    hint: 'Use the strongest count, including the count that just broke. Do not scale the contact.',
  },
);
