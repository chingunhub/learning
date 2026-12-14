import { expect } from 'expect';

import { newTape, write } from '../src/tape.js';

const blank = '..........';
const spin = {
  goal: 'spin',
  queue: 'T',
  rows: [...Array(5).fill(blank), '...#......', '###...####', '####.#####'],
};

test(
  'Two empty tapes own their starting rows',
  () => {
    const start = { seed: 4, puzzle: structuredClone(spin) };
    const a = newTape(start),
      b = newTape(start);
    expect(a).toEqual({ start, frames: 0, events: [] });
    start.puzzle.rows[0] = '.........#';
    expect(a.start.puzzle.rows[0]).toBe(blank);
    a.start.puzzle.rows[0] = '#.........';
    expect(b.start.puzzle.rows[0]).toBe(blank);
    write(a, 'L');
    expect(b.events).toEqual([]);
  },
  { hint: 'Use a deep copy for the start, including the array inside the puzzle.' },
);

test(
  'The first command belongs to frame one',
  () => {
    const t = newTape({ seed: 0, puzzle: null });
    write(t, 'R');
    expect(t.events).toEqual([{ frame: 1, key: 'R' }]);
    expect(t.frames).toBe(1);
  },
  { hint: 'The unplayed board is frame zero.' },
);

test(
  'Leading, inner and trailing silence all cost time',
  () => {
    const t = newTape({ seed: 3, puzzle: null });
    for (const k of [null, null, 'C', null, 'X', null, null]) write(t, k);
    expect([t.frames, t.events]).toEqual([
      7,
      [
        { frame: 3, key: 'C' },
        { frame: 5, key: 'X' },
      ],
    ]);
  },
  { hint: 'Count quiet frames even when there is no event to store.' },
);

test(
  'Repeated requests are not merged',
  () => {
    const t = newTape({ seed: 4, puzzle: null });
    for (let i = 0; i < 8; i++) write(t, 'L');
    expect(t.events.map((x) => x.frame)).toEqual([1, 2, 3, 4, 5, 6, 7, 8]);
  },
  { hint: 'The engine decides whether a request can move the piece. The recorder just logs it.' },
);
