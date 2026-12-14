import { rotateRight, rotateLeft } from './src/rotate.js';

// Follow the 2. Does a turn and its inverse put it back?
const shape = [
  [0, 2, 0],
  [1, 1, 1],
  [0, 0, 0],
];
const right = rotateRight(shape);
if (right) console.log(rotateLeft(right));
