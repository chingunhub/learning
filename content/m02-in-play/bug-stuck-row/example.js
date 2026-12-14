import { createGrid, clearRows } from './src/grid.js';

const grid = createGrid();
grid[17][4] = 'blue';
grid[18].fill('gold');
grid[19].fill('red');
const lines = clearRows(grid);
console.log([lines, grid[19][4]]);
