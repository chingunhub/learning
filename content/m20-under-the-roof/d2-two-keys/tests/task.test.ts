import { expect } from 'expect';
import * as subject from '../src/arrivals.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { trace } from '../src/evidence.js';
import { landingKey } from '../cpu/straight.js';
import { collides } from '../engine/collision.js';
import { pieceCells } from '../engine/pieces.js';

test(
  'Every open-well T lock once',
  () => {
    const v = view();
    const choices = subject.arrivals(v.grid, v.piece);
    expect(choices).toHaveLength(34);
    expect(new Set(choices.map((m) => landingKey(m.piece))).size).toBe(34);
    expect(choices.every((m) => m.spin === 'none')).toBe(true);
  },
  { hint: 'There are eight legal columns for each horizontal T and nine for each vertical T.' },
);

test(
  'One geometry can give two scores',
  () => {
    const v = view(mini, 'S');
    const answers = subject
      .arrivals(v.grid, v.piece)
      .filter((c) => landingKey(c.piece) === '17,3/18,3/18,4/19,4');
    expect(answers.map((c) => c.spin).sort()).toEqual(['mini', 'none']);
  },
  { hint: 'Consider landing on an already queued pose. Was the new incoming step a kick?' },
);

test(
  'Every route is a replayable witness, including a triple',
  () => {
    const v = view(triple);
    const before = JSON.stringify(v);
    const choices = subject.arrivals(v.grid, v.piece);
    expect(
      choices.some((m) => m.spin === 'full' && landingKey(m.piece) === '17,4/18,3/18,4/19,4'),
    ).toBe(true);
    for (const m of choices) {
      const result = trace(v.grid, v.piece, m.moves);
      expect(landingKey(result.piece)).toBe(landingKey(m.piece));
      expect(result.spin).toBe(m.spin);
      expect(collides(v.grid, { ...m.piece, row: m.piece.row + 1 })).toBe(true);
    }
    expect(JSON.stringify(v)).toBe(before);
  },
  { hint: 'Continue moving after first contact. Keep all the steps down before a late rotation.' },
);

test(
  'An invalid start or an invisible lock pays nothing',
  () => {
    const { grid, piece } = view();
    expect(subject.arrivals(grid, { ...piece, row: -5 })).toEqual([]);
    expect(subject.arrivals(grid, { ...piece, col: -4 })).toEqual([]);
    const roof = boardFrom(Array(20).fill('#########.'));
    const choices = subject.arrivals(roof, { ...piece, row: -3 });
    expect(choices.every((m) => pieceCells(m.piece).every((cell) => cell.row >= 0))).toBe(true);
  },
  { hint: 'Check the starting pose. Inspect filled cells, not padding, for visible locks.' },
);

test(
  "O rotations don't multiply the results",
  () => {
    const { grid, piece } = view([], 'O');
    expect(subject.arrivals(grid, piece)).toHaveLength(9);
  },
  { hint: 'A landing key contains the occupied cells and spin, not the facing.' },
);
