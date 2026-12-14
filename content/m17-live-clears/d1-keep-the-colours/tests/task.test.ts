import { expect } from 'expect';
import * as subject from '../src/capture.js';

test(
  'A placement with no clear leaves a fresh empty list',
  () => {
    const game = { clearing: null, grid: [['orange', null]] };
    expect(subject.takeCells(game)).toEqual([]);
    expect(subject.takeCells(game)).not.toBe(subject.takeCells(game));
  },
  { hint: 'Check game.clearing before reading its rows.' },
);

test(
  'A full row keeps its original position and its separate colours',
  () => {
    const grid = [
      [null, null],
      ['teal', 'violet'],
    ];
    const cells = subject.takeCells({ grid, clearing: { rows: [1] } });
    expect(cells).toEqual([
      { row: 1, col: 0, color: 'teal' },
      { row: 1, col: 1, color: 'violet' },
    ]);
  },
  { hint: 'Read each column of the named row, starting at zero.' },
);

test(
  'Only named rows are copied, in the supplied order',
  () => {
    const rows = Object.freeze([2, 0]);
    const grid = Object.freeze([['red'], ['skip'], ['gold']].map((row) => Object.freeze(row)));
    expect(subject.takeCells({ grid, clearing: { rows } })).toEqual([
      { row: 2, col: 0, color: 'gold' },
      { row: 0, col: 0, color: 'red' },
    ]);
  },
  { hint: 'Use row numbers from the list, even when they are far apart.' },
);

test(
  'The picture survives writes and row removal',
  () => {
    const grid = [['a', 'b', 'c']];
    const snap = subject.takeCells({ grid, clearing: { rows: [0] } });
    expect(grid).toEqual([['a', 'b', 'c']]);
    grid[0].fill(null);
    grid.pop();
    expect(snap.map((cell) => cell.color)).toEqual(['a', 'b', 'c']);
  },
  { hint: 'Each record should own its colour string. Do not save a reference to the live row.' },
);
