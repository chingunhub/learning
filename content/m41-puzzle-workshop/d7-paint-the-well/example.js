import { paint, lift } from './src/brush.js';

const empty = Array(8).fill('..........');
const marked = paint(
  empty,
  [
    [7, 0],
    [7, 1],
    [7, 1],
    [8, 3],
  ],
  '#',
);
console.log(empty[7], marked[7]);
console.log(lift(marked, 4)?.slice(-2));
