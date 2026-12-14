import { createGrid, clearRows } from '../src/grid.js';
import { expect } from 'expect';

test(
  'Report · One full row survives',
  () => {
    const grid = createGrid();
    grid[17][4] = 'blue';
    grid[18].fill('gold');
    grid[19].fill('red');
    const lines = clearRows(grid);
    expect([lines, grid[19][4]]).toEqual([2, 'blue']);
  },
  { hint: 'Track a row by its cells as well as its current index.' },
);
