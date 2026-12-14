import { expect } from 'expect';
import * as subject from '../src/power.js';
import { seededGame } from '../cpu/turn.js';
import { createPiece } from '../engine/pieces.js';
import { createGrid } from '../engine/grid.js';
import { boardFrom } from '../cpu/scenarios.js';
import { GARBAGE } from '../rivals/counter.js';
const shot = (rows = 0, extra = {}) => ({
  rows,
  spin: 'none',
  type: 'I',
  chain: 0,
  combo: rows ? 1 : 0,
  perfect: false,
  broke: 0,
  lost: 0,
  points: 0,
  cells: [],
  ...extra,
});

test(
  'A quiet lock sends nothing and never cashes out a chain',
  () => {
    const zero = { base: 0, extra: 0, charge: 0, total: 0 };
    expect(subject.power(null)).toEqual(zero);
    expect(subject.power(shot(0, { spin: 'full', chain: 8, broke: 7, combo: 10 }))).toEqual(zero);
  },
  { hint: 'Start with the no-clear rule. A spin without a line can earn points but no attack.' },
);

test(
  'Read the landing, not the points',
  () => {
    for (const [spin, answers] of [
      ['none', [0, 1, 2, 4]],
      ['mini', [1, 2, 3, 5]],
      ['full', [2, 4, 6, 8]],
    ]) {
      for (const [i, n] of answers.entries()) {
        const note = Object.freeze(shot(i + 1, { spin, points: 30000, chain: 1 }));
        expect(subject.power(note)).toEqual({ base: n, extra: 0, charge: 0, total: n });
      }
    }
  },
  { hint: 'A mini gets one above an ordinary clear. A full spin uses twice the lines instead.' },
);

test(
  'Only the links after the first clear scale the attack',
  () => {
    expect(subject.power(shot(2, { spin: 'full', chain: 2, combo: 5 }))).toEqual({
      base: 5,
      extra: 5,
      charge: 0,
      total: 10,
    });
    expect(subject.power(shot(3, { combo: 4, broke: 3 }))).toEqual({
      base: 2,
      extra: 1,
      charge: 0,
      total: 3,
    });
    expect(
      [1, 2, 5, 6, 15, 16, 40].map((combo) => subject.power(shot(1, { combo })).extra),
    ).toEqual([0, 1, 1, 2, 2, 3, 3]);
  },
  { hint: 'Subtract one from combo. Apply the single thresholds only to a base of zero.' },
);

test(
  'A perfect finish keeps only the charge bonus',
  () => {
    expect(subject.power(shot(4, { perfect: true, chain: 7, combo: 21 }))).toEqual({
      base: 10,
      extra: 0,
      charge: 0,
      total: 10,
    });
    expect(subject.power(shot(2, { perfect: true, broke: 4, combo: 11 }))).toEqual({
      base: 10,
      extra: 0,
      charge: 4,
      total: 14,
    });
    expect(subject.power(shot(1, { broke: 8, combo: 6 })).total).toBe(10);
  },
  { hint: 'Ten replaces the base and combo. Add the old chain once if the clear broke it.' },
);
