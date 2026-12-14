import { outline } from './src/sight.js';
const cells = [{ col: 1, row: 3 }, { col: 2, row: 3 }];
const edges = outline(cells);
console.log(edges.length, edges);
