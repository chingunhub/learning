import { expect } from 'expect';
import { measure } from '../src/features.js';
import { boardFrom } from '../src/scenarios.js';

test(
  'an empty well has ten zero heights',
  () => {
    expect(measure(boardFrom([]))).toEqual({ heights: Array(10).fill(0), height: 0, holes: 0, bumpiness: 0 });
  },
  { hint: 'Keep a column in the heights array even if it never has a roof.' },
);

test(
  'height measures the distance from the first block to the floor',
  () => {
    const stats = measure([
      [null, 'T', null],
      ['I', null, null],
      ['I', 'O', null],
    ]);
    expect(stats.heights).toEqual([2, 3, 0]);
    expect(stats.height).toBe(5);
  },
  { hint: 'For a roof at row r, the height is grid.length - r. Add all column heights.' },
);

test(
  'every empty cell below a roof counts, including separated holes',
  () => {
    const stats = measure([
      ['X', null],
      [null, null],
      ['X', 'O'],
      [null, null],
      [null, 'O'],
    ]);
    expect(stats.holes).toBe(4);
  },
  { hint: 'Seeing another block below a roof does not reset the hole count.' },
);

test(
  'roughness sums absolute differences between adjacent columns only',
  () => {
    expect(measure(boardFrom(['.#........', '##........', '###......#'])).bumpiness).toBe(5);
    expect(measure([['O'], [null]])).toEqual({ heights: [2], height: 2, holes: 1, bumpiness: 0 });
  },
  { hint: 'Include transitions into empty columns. The outside walls are not neighbors.' },
);

test(
  'measuring does not paint or rearrange the grid',
  () => {
    const grid = Object.freeze([Object.freeze([null, 'X']), Object.freeze(['X', null])]);
    expect(measure(grid).holes).toBe(1);
  },
  { hint: 'Use your own heights array. Measuring only reads the cells.' },
);
