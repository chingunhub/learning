import { solve } from './src/solve.js';

const puzzle = { goal: 'perfect', queue: 'I', rows: [...Array(7).fill('..........'), '###....###'] };
console.log(solve(puzzle, 0));
console.log(solve(puzzle, 1));
