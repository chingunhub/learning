import { expect } from 'expect';
import * as subject from '../src/climb.js';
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

const cell = (row, color = GARBAGE) => ({ row, col: 0, color });

test(
  'Dig supplies six rows and counts rows instead of grey cells',
  () => {
    const state = Object.freeze(subject.start('dig'));
    expect(state).toEqual({ rise: 6, sent: 6, dug: 0, due: 4000, waiting: 0, done: false });
    const note = shot(3, { cells: [cell(17), cell(17), cell(18), cell(19, '#aabbcc')] });
    const next = subject.climb('dig', state, note, 50000);
    expect(next).toEqual({ rise: 2, sent: 8, dug: 2, due: 4000, waiting: 0, done: false });
    expect(subject.climb('dig', next, shot(0), 52000)).toMatchObject({ rise: 0, sent: 8, dug: 2 });
  },
  {
    hint: "Filter for garbage before taking distinct row numbers. This mode doesn't use deadlines.",
  },
);

test(
  'The twentieth row supplied and the twentieth row removed are different events',
  () => {
    const state = { ...subject.start('dig'), dug: 13, sent: 19 };
    const next = subject.climb(
      'dig',
      state,
      shot(3, { cells: [cell(17), cell(18), cell(19)] }),
      100,
    );
    expect(next).toMatchObject({ dug: 16, sent: 20, rise: 1, done: false });
    expect(
      subject.climb('dig', next, shot(4, { cells: [16, 17, 18, 19].map((r) => cell(r)) }), 200),
    ).toMatchObject({ dug: 20, sent: 20, rise: 0, done: true });
  },
  { hint: 'Cap replacements using sent. Decide completion using dug.' },
);

test(
  'A late lock collects all due waves without drift',
  () => {
    const state = subject.start('survival');
    expect(state).toEqual({ rise: 0, sent: 0, dug: 0, due: 4000, waiting: 0, done: false });
    expect(subject.climb('survival', state, shot(), 3999)).toEqual(state);
    const held = subject.climb('survival', state, shot(1, { cells: [cell(19)] }), 12000);
    expect(held).toMatchObject({ due: 15750, waiting: 3, rise: 0, sent: 0, dug: 1 });
    const paid = subject.climb('survival', held, shot(), 15300);
    expect(paid).toMatchObject({ due: 15750, waiting: 0, rise: 3, sent: 3, done: false });
  },
  { hint: 'Step from deadline to deadline. A clear postpones the debt.' },
);

test(
  'A late rise is capped and the interval has a floor',
  () => {
    const state = Object.freeze({ ...subject.start('survival'), due: 150000, waiting: 3, sent: 5 });
    const next = subject.climb('survival', state, shot(), 154000);
    expect(next).toMatchObject({ waiting: 4, rise: 4, sent: 9, due: 155000 });
    expect(subject.climb('survival', next, shot(), 154100)).toMatchObject({
      waiting: 0,
      rise: 4,
      sent: 13,
      due: 155000,
    });
  },
  {
    hint: 'Even at high speed the next deadline is at least a second later. Only pay four at a time.',
  },
);
