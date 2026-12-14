import { expect } from 'expect';
import * as subject from '../src/master.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
const plain = {
  piece: { type: 'J' },
  spin: 'none',
  cleared: 1,
  difficult: false,
  perfect: false,
  stats: { heights: [1, 2, 1], height: 4, holes: 0, bumpiness: 2 },
};

test(
  'Even the least bad move wins. Ties keep their order.',
  () => {
    const items = [{ v: -12 }, { v: -3, id: 1 }, { v: -3, id: 2 }];
    let count = 0;
    const winner = subject.bestOf(items, (x) => {
      count++;
      return x.v;
    });
    expect(winner).toEqual({ v: -3, id: 1, value: -3 });
    expect(count).toBe(3);
    expect(items[1]).toEqual({ v: -3, id: 1 });
    expect(items[0].v).toBe(-12);
    expect(subject.bestOf([], () => 0)).toBeNull();
  },
  { hint: 'Start with no winner. Compare with > after the first offer.' },
);

test(
  'Only the highest column adds a danger charge',
  () => {
    expect(subject.stackValue(plain)).toBeCloseTo(5.4);
    expect(
      subject.stackValue({
        ...plain,
        stats: { height: 20, heights: [16, 4], bumpiness: 12, holes: 2 },
      }),
    ).toBeCloseTo(-83.8);
    expect(subject.stackValue({ ...plain, perfect: true })).toBeCloseTo(125.4);
  },
  { hint: 'Subtract twelve, clamp at zero, square, then multiply the result by four.' },
);

test(
  "A spin that clears nothing doesn't earn a premium",
  () => {
    const m = { ...plain, cleared: 0, piece: { type: 'T' }, spin: 'full' };
    expect(subject.masterValue(m, 80)).toBeCloseTo(-2.6);
    expect(subject.masterValue(plain, 4)).toBeCloseTo(-2.6);
    expect(subject.masterValue(plain, 99)).toBeCloseTo(-6.6);
    expect(subject.masterValue({ ...plain, spin: 'mini', difficult: true })).toBeCloseTo(18.4);
    expect(subject.masterValue({ ...plain, difficult: true, cleared: 4 })).toBeCloseTo(39.4);
  },
  { hint: 'Check lines before paying for a spin or ending a chain.' },
);

test(
  'Master uses the pocket and finds the triple',
  () => {
    const roots = offers(view(triple, 'O', 'JL', 'T', true));
    const best = subject.bestOf(roots, (x) => subject.masterValue(x, 4));
    expect(best).toMatchObject({
      spin: 'full',
      cleared: 3,
      stats: { holes: 1 },
      piece: { type: 'T' },
    });
    expect(best.moves[0]).toBe('hold');
    expect(best.value).toBeCloseTo(41.5);
  },
  { hint: 'Include the stack, difficult, full-spin and T bonuses in a single grade.' },
);
