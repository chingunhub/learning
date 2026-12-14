import { expect } from 'expect';
import * as subject from '../src/garbage.js';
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
  'Use every possible gap with one draw per row',
  () => {
    let calls = 0;
    const sequence = [0, 0, 0.999, 0.5, 0.5];
    const result = subject.gaps(sequence.length, () => sequence[calls++]);
    expect(result).toEqual([0, 1, 9, 4, 5]);
    expect(calls).toBe(5);
    expect(subject.gaps(0, () => 0)).toEqual([]);
    expect(subject.gaps(3, () => 0, 0)).toEqual([1, 0, 1]);
  },
  {
    hint: 'When last is zero, there are still only nine choices. Move a ticket at the gap itself to the right too.',
  },
);

test(
  'Every previous column can be skipped',
  () => {
    for (let last = 0; last < 10; last++) {
      const gaps = Array.from(
        { length: 9 },
        (_, n) => subject.gaps(1, () => (n + 0.25) / 9, last)[0],
      );
      expect(gaps).toEqual([0, 1, 2, 3, 4, 5, 6, 7, 8, 9].filter((i) => i !== last));
    }
  },
  { hint: 'Order the nine tickets by column. Skip the old gap in a single step.' },
);

test(
  'Stack new rows at the floor and keep the source independent',
  () => {
    const source = boardFrom(['#.........']).slice(-5);
    const old = JSON.stringify(source);
    const r = subject.raise(source, [4, 2]);
    expect(r.overflow).toBe(false);
    expect(r.grid.length).toBe(5);
    expect(r.grid[2]).toEqual(source[4]);
    expect(r.grid[3]).toEqual(Array.from({ length: 10 }, (_, x) => (x === 4 ? null : GARBAGE)));
    expect(r.grid[4].indexOf(null)).toBe(2);
    r.grid[2][1] = 'edit';
    expect(JSON.stringify(source)).toBe(old);
    expect(subject.raise(source, []).grid[0]).not.toBe(source[0]);
  },
  { hint: 'Rows are independent arrays. Push the gaps from first to last.' },
);

test(
  'Later empty rows cannot clear overflow',
  () => {
    const field = createGrid().slice(0, 4);
    field[0][2] = '#fff';
    expect(subject.raise(field, [1, 2, 3]).overflow).toBe(true);
    expect(subject.raise(createGrid().slice(0, 2), [1, 2, 3]).overflow).toBe(true);
    expect(subject.raise(createGrid().slice(0, 2), [1, 2]).overflow).toBe(false);
  },
  { hint: 'Use a flag that starts false and can only become true.' },
);
