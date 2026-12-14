import { expect } from 'expect';
import * as subject from '../src/links.js';

test(
  'A tile starts at the centre of its top left cell',
  () => {
    const g = [
      ['a', 'b', 'c'],
      ['d', null, 'f'],
    ];
    expect(subject.corners(g, 0, 1)).toEqual(['b', 'c', null, 'f']);
    expect(subject.corners(g, 0, 0)).toEqual(['a', 'b', 'd', null]);
  },
  { hint: 'Read across once, then down one row and across again.' },
);

test(
  'Missing rows and columns on either side are empty',
  () => {
    const g = Object.freeze([Object.freeze(['gold'])]);
    expect(subject.corners(g, -1, -1)).toEqual([null, null, null, 'gold']);
    expect(subject.corners(g, 0, 0)).toEqual(['gold', null, null, null]);
    expect(subject.corners(g, 1, 2)).toEqual([null, null, null, null]);
  },
  { hint: 'Guard a missing row as well as a missing column.' },
);

test(
  'All sixteen patterns keep a separate identity',
  () => {
    for (let value = 0; value < 16; value++) {
      const colors = [1, 2, 4, 8].map((bit, i) => (value & bit ? 'colour' + i : null));
      expect(subject.mask(Object.freeze(colors))).toBe(value);
    }
  },
  { hint: 'Add each occupied position’s weight once, even when adjacent colours differ.' },
);

test(
  'Light depends on impact and reaches zero without coming back',
  () => {
    expect(subject.pulse(0, 0)).toBeCloseTo(0.25);
    expect(subject.pulse(0, 22)).toBeCloseTo(1);
    expect(subject.pulse(160, 8)).toBeCloseTo(0.15625);
    for (const t of [-30, 320, 480]) expect(subject.pulse(t, 16)).toBe(0);
  },
  { hint: 'Check age before squaring. A negative number squared would light the well again.' },
);
