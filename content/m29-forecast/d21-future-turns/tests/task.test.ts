import { expect } from 'expect';
import * as subject from '../src/future.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
import { straightDrops } from '../cpu/straight.js';
import { pack } from '../src/patterns.js';

test(
  'The root treats the active piece separately',
  () => {
    for (const hold of [null, 'S']) {
      const v = view([], 'T', 'IOL', hold, true);
      for (const offer of offers(v, straightDrops)) {
        const used = offer.moves[0] === 'hold';
        expect(subject.rootState(v, offer)).toEqual({
          rows: pack(offer.grid),
          index: Number(used && !hold),
          hold: used ? 'T' : hold,
        });
      }
    }
  },
  { hint: 'Only the first hold into an empty pocket consumes the next letter.' },
);

test(
  'Keep, replace and fill the pocket',
  () => {
    const next = ['I', 'J', 'O', 'S'];
    expect(subject.options({ rows: [], hold: null, index: 1 }, next)).toEqual([
      { type: 'J', hold: null, index: 2 },
      { type: 'O', hold: 'J', index: 3 },
    ]);
    expect(subject.options({ rows: [1], hold: 'Z', index: 1 }, next)).toEqual([
      { type: 'J', hold: 'Z', index: 2 },
      { type: 'Z', hold: 'J', index: 2 },
    ]);
  },
  { hint: 'After the root, picking up the current letter already costs one.' },
);

test(
  'Never guess a missing piece or swap identical letters',
  () => {
    expect(subject.options({ index: 2, hold: 'O' }, ['L', 'J'])).toEqual([]);
    expect(subject.options({ index: 0, hold: 'S' }, ['S', 'T'])).toEqual([
      { type: 'S', index: 1, hold: 'S' },
    ]);
    expect(subject.options({ index: 0, hold: null }, ['O'])).toEqual([
      { type: 'O', index: 1, hold: null },
    ]);
  },
  { hint: 'Require a current type, then test the exchange separately.' },
);

test(
  'The ceiling belongs to every branch',
  () => {
    const a = { rows: [255, 255], hold: null, index: 0 },
      next = ['O', 'I', 'Z'];
    const results = subject.children(a, next, 2);
    expect(results).toEqual([{ rows: [], cleared: 2, index: 1, hold: null }]);
    expect(subject.children(a, next, 1)).toEqual([]);
    expect(a).toEqual({ rows: [255, 255], hold: null, index: 0 });
    expect(next).toEqual(['O', 'I', 'Z']);
  },
  {
    hint: "The long bar can't fit in this box. Preserve the clear count and cursor on the one O landing.",
  },
);

test(
  'Siblings have independent arrays and stable order',
  () => {
    const results = subject.children({ rows: [], hold: null, index: 0 }, ['I', 'O']);
    expect(results).toHaveLength(26);
    expect(results[0]).toEqual({ rows: [15], cleared: 0, hold: null, index: 1 });
    expect(results[17]).toEqual({ rows: [3, 3], cleared: 0, hold: 'I', index: 2 });
    results[17].rows[0] = 0;
    expect(results[18].rows[0]).toBe(6);
  },
  { hint: 'The 17 I footprints come before all 9 O footprints.' },
);
