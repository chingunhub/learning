import { expect } from 'expect';
import * as subject from '../src/area.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}

test(
  'Twelve cells admit two placement counts in a seven-turn horizon',
  () => {
    const grid = boardFrom(['######....', '######....']);
    const before = JSON.stringify(grid);
    expect(subject.lengths(grid, 7)).toEqual([2, 7]);
    expect(subject.lengths(grid, 1)).toEqual([]);
    expect(JSON.stringify(grid)).toBe(before);
  },
  { hint: 'Find every length from one through the bound, including the last.' },
);

test(
  'Scattered cells eliminate an apparent fit',
  () => {
    const spread = boardFrom(Array(6).fill('#.........'));
    expect(subject.lengths(spread, 10)).toEqual([]);
    expect(subject.lengths(spread, 16)).toEqual([16]);
  },
  { hint: "Ten, thirty and fifty cells can't clear six different occupied rows." },
);

test(
  'Ignore blank rows and use the board width',
  () => {
    const grid = boardFrom(['######....', '..........', '######....', '..........']);
    expect(subject.lengths(grid, 2)).toEqual([2]);
    expect(subject.lengths([[null, null, null, null]], 3)).toEqual([1, 2, 3]);
  },
  {
    hint: 'A high overhang can still occupy just two rows. Read the width instead of assuming ten.',
  },
);

test(
  'An empty board needs a new placement',
  () => {
    expect(subject.lengths(boardFrom([]), 10)).toEqual([5, 10]);
    expect(subject.lengths(boardFrom([]), 0)).toEqual([]);
    expect(subject.lengths(boardFrom(['#.........']), 80)).toEqual([]);
  },
  {
    hint: 'Start counting at one. An odd number of starting cells cannot reach a multiple of ten by adding fours.',
  },
);
