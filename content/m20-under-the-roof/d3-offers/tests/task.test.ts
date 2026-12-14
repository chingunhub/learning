import { expect } from 'expect';
import * as subject from '../src/offers.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { straightDrops } from '../cpu/straight.js';
import { measure } from '../cpu/features.js';

test(
  'A held T can triple without spending a preview letter',
  () => {
    const start = view(triple, 'O', 'JLS', 'T', true);
    const before = JSON.stringify(start);
    const x = subject.offers(start).find((m) => m.cleared === 3);
    expect(x?.moves[0]).toBe('hold');
    expect(x).toMatchObject({
      difficult: true,
      perfect: false,
      spin: 'full',
      piece: { type: 'T' },
    });
    expect(x.stats).toEqual(measure(x.grid));
    expect(x.after).toEqual({
      grid: x.grid,
      piece: createPiece('J'),
      hold: 'O',
      canHold: true,
      next: ['L', 'S'],
    });
    expect(JSON.stringify(start)).toBe(before);
  },
  {
    hint: 'The held T came out of the pocket. The next J is still available for the following turn.',
  },
);

test(
  'An empty hold consumes one more letter',
  () => {
    const offers = subject.offers(view(double, 'J', 'TSI', null, true));
    const x = offers.find((m) => m.moves[0] === 'hold' && m.spin === 'full' && m.cleared === 2);
    expect(x?.after).toMatchObject({ piece: { type: 'S' }, hold: 'J', next: ['I'] });
    expect(offers[0].moves[0]).not.toBe('hold');
  },
  { hint: 'Read the branch queue, since the hold helper already removed the T.' },
);

test(
  'Straight drops work as a second search',
  () => {
    let calls = 0;
    const list = subject.offers(
      view(['####..####', '####..####'], 'O', 'I', null, true),
      (grid, piece) => {
        calls++;
        return straightDrops(grid, piece);
      },
    );
    expect(calls).toBe(2);
    const empty = list.find((x) => x.perfect);
    expect(empty).toMatchObject({
      spin: 'none',
      cleared: 2,
      difficult: false,
      stats: { height: 0, holes: 0 },
    });
    expect(list.find((m) => m.moves[0] === 'hold').after).toBeNull();
  },
  { hint: 'The search is a function argument. Its results can omit spin.' },
);

test(
  'A turn with no preview keeps its moves',
  () => {
    const list = subject.offers(view([], 'O'), straightDrops);
    expect(list).toHaveLength(9);
    expect(list.every((m) => m.after === null && !m.perfect && m.moves.at(-1) === 'drop')).toBe(
      true,
    );
  },
  { hint: 'The lack of a next turn stops a forecast, not this placement.' },
);

test(
  'Refuse an illegal suggestion and an invisible lock',
  () => {
    const start = view(['#########.', ...Array(19).fill('..........')], 'O');
    start.piece.row = -3;
    const search = (grid, piece) => [
      { piece, moves: ['drop'] },
      { piece: { ...piece, col: -1 }, moves: ['drop'] },
    ];
    expect(subject.offers(start, search)).toEqual([]);
  },
  {
    hint: 'Check for null before reading the simulation. Inspect the final four cells, not just the box.',
  },
);
