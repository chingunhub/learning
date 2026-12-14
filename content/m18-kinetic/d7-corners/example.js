import { corners, mask } from './src/links.js';

// Fill a diagonal. Now replace one null with a colour.
const grid = [['T', null], [null, 'L']];
const colors = corners(grid, 0, 0);
if (colors) console.log(mask(colors));
