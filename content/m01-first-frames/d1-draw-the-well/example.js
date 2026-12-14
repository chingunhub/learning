import { createGrid } from './src/grid.js';
import { drawCell } from './src/render.js';

// Put one blue cell in the second row.
// Before you run it, which other cells should change?
const grid = createGrid();
if (grid?.[1]) {
  grid[1][3] = '#5aa9e6';
  console.log(grid[0][3], grid[1][3]);
} else {
  console.log('Try returning two or more rows from createGrid.');
}

// These drawing calls can run even while createGrid is unfinished.
const ctx = document.querySelector('canvas').getContext('2d');
drawCell(ctx, 3, 1, '#5aa9e6');
drawCell(ctx, 1, 3, '#f2a65a');
