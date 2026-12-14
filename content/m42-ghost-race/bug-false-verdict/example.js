import { solve } from './src/solve.js';
const puzzle = {
  goal: 'perfect',
  queue: 'OO',
  rows: [...Array(6).fill('..........'), '##....####', '##....####'],
};
console.log(solve(puzzle, 1));
console.log(solve(puzzle, 2));
