import { expect } from 'expect';
import * as subject from '../src/finish.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
import { trace } from '../src/evidence.js';
const pair = ['######....', '######....'];

test(
  'A complete two-turn route replays to an empty grid',
  () => {
    const start = view(pair, 'O', 'OJI');
    const out = subject.finish(start, 2, 24);
    expect(out.status).toBe('solved');
    expect(out.plan).toHaveLength(2);
    let v = start;
    for (const move of out.plan) {
      const lock = trace(v.grid, v.piece, move.moves);
      expect(lock.piece).toEqual(move.piece);
      v = move.after;
    }
    expect(out.plan.at(-1).perfect).toBe(true);
    expect(v.grid.flat().every((c) => c === null)).toBe(true);
  },
  {
    hint: 'Return offers in play order by adding the current move before a successful child plan.',
  },
);

test(
  'One allowance is shared by all recursive calls',
  () => {
    const start = view(pair, 'O', 'OJI');
    let calls = 0;
    const out = subject.finish(start, 2, 1, (state) => {
      calls++;
      return offers(state);
    });
    expect(calls).toBe(1);
    expect(out).toEqual({ status: 'limit', plan: [], used: 1, hits: 0 });
  },
  { hint: 'Stop immediately at a limit. Check it before generating the next set of choices.' },
);

test(
  'Find a win anywhere in the current list before going deeper',
  () => {
    const v = view(['########..', '########..'], 'O', 'OOO');
    const out = subject.finish(v, 6, 1);
    expect(out.status).toBe('solved');
    expect(out.plan).toHaveLength(1);
    expect(out.used).toBe(1);
  },
  { hint: 'Inspect all the immediate offers. A perfect one needs no child.' },
);

test(
  'An impossible area costs nothing. A real dead end costs one.',
  () => {
    const v = view(pair, 'O', 'OJI');
    const skip = subject.finish(v, 1, 0, () => {
      throw Error('Impossible by area');
    });
    expect(skip).toEqual({ status: 'none', plan: [], used: 0, hits: 0 });
    const dead = subject.finish(v, 2, 1, () => []);
    expect(dead).toEqual({ status: 'none', plan: [], used: 1, hits: 0 });
  },
  { hint: 'Area first, then a remembered result, then the budget.' },
);

test(
  'Only complete failures can be remembered',
  () => {
    const v = view(pair, 'O', 'OI');
    const child = view(['########..', '########..'], 'O');
    const expand = (state) => (state === v ? [{ after: child }, { after: child }] : []);
    const out = subject.finish(v, 2, 2, expand, (state, n) => String(n));
    expect(out).toEqual({ status: 'none', plan: [], used: 2, hits: 1 });
    expect(subject.finish(v, 2, 1, expand).status).toBe('limit');
  },
  { hint: 'Call known before the budget check and remember only after the final child fails.' },
);
