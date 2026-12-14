import * as well from './src/grid.js';

// Tiny rows make the search easier to follow.
const grid = [['I', 'I'], ['T', null], ['O', 'O']];
if (well.fullRows) {
  const full = well.fullRows(grid);
  console.log(full, grid);
} else console.log('Add fullRows in grid.js to inspect the search.');
