import { expect } from 'expect';
import { solve } from '../src/solve.js';

test(
  'Report · A false verdict',
  () => {
    const puzzle = {
      goal: 'perfect',
      queue: 'OO',
      rows: [...Array(6).fill('..........'), '##....####', '##....####'],
    };
    expect(solve(puzzle, 1)).toEqual({ status: 'limit', path: '', used: 1 });
    expect(solve(puzzle, 2).status).toBe('solved');
    expect(solve({ ...puzzle, queue: 'O' }, 1).status).toBe('impossible');
  },
  { hint: 'What evidence does the solver have when it runs out of work allowance?' },
);
