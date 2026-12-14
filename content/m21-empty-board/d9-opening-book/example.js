import { missing } from './src/book.js';
import { layouts } from './src/layouts.js';

// Feed a layout an empty box. Which pieces still need a home?
const rows = layouts[0].rows;
const grid = Array.from({ length: 4 }, () => Array(10).fill(null));
console.log(rows);
console.log(missing(grid, rows));
