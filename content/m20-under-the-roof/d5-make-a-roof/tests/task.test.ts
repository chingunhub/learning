import { expect } from 'expect';
import * as subject from '../src/setups.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
import { arrivals } from '../src/arrivals.js';
import { trace } from '../src/evidence.js';

test(
  'A promising row has room for one to three new cells',
  () => {
    expect(subject.windows(boardFrom([...triple, '##########', '..#..#####']))).toBe(3);
    expect(subject.windows(boardFrom(double))).toBe(2);
  },
  { hint: 'Drop rows with zero gaps or more than three. Count all the others.' },
);

test(
  'A J builds a double with a playable reply',
  () => {
    const v = view(double.slice(1), 'J', 'TZ');
    const first = subject.setUp(v, offers(v));
    expect(first?.reply).toMatchObject({ cleared: 2, spin: 'full', piece: { type: 'T' } });
    expect(first.cleared).toBe(0);
    expect(first.value).toBeCloseTo(first.reply.value - 2);
    expect(trace(first.grid, first.after.piece, first.reply.moves).spin).toBe('full');
  },
  { hint: 'Measure the holes added by this move. Search only the next T without another hold.' },
);

test(
  'A Z caps a triple within four searches',
  () => {
    const v = view(triple.slice(1), 'Z', 'TO');
    const roots = offers(v);
    const before = JSON.stringify(roots);
    let calls = 0;
    const first = subject.setUp(v, roots, 4, (grid, piece) => {
      calls++;
      expect(piece.type).toBe('T');
      return arrivals(grid, piece);
    });
    expect(first?.reply).toMatchObject({ cleared: 3, spin: 'full' });
    expect(calls).toBeGreaterThan(0);
    expect(calls).toBeLessThanOrEqual(4);
    expect(JSON.stringify(roots)).toBe(before);
  },
  {
    hint: 'With three promising rows, first try roofs that bury four cells. Stop after the allotted searches.',
  },
);

test(
  'No invented T or wasted search',
  () => {
    const never = () => {
      throw Error('Spent a search we did not have');
    };
    for (const [v, budget] of [
      [view(triple, 'T', 'TI'), 4],
      [view(double.slice(1), 'J', 'TO'), 0],
      [view(double.slice(1), 'J', 'L'), 4],
    ]) {
      expect(subject.setUp(v, offers(v), budget, never)?.moves.at(-1)).toBe('drop');
    }
    expect(subject.setUp(view(), [], 5, never)).toBeNull();
  },
  {
    hint: 'If you have the strong clear now, no visible T, or no budget, play the immediate winner.',
  },
);

test(
  "A bad roof doesn't earn the reward",
  () => {
    const v = view(double.slice(1), 'J', 'TZ');
    const roots = offers(v);
    const zero = subject.setUp(v, roots, 0);
    const denied = subject.setUp(v, roots, 12, () => []);
    expect(denied).toEqual(zero);
  },
  { hint: 'If no full double or triple was found, keep the default decision.' },
);
