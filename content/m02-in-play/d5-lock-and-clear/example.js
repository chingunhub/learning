import * as well from './src/grid.js';

// Which rows will still contain a blue cell?
const blue = '#5aa9e6';
const grid = [
  [blue, null, null, null, null, null, null, null, null, null],
  new Array(10).fill(blue),
  new Array(10).fill(blue),
];
if (well.clearRows) {
  const count = well.clearRows(grid);
  console.log(count, grid[2]);
} else {
  console.log('Export clearRows in grid.js, then try again.');
}
