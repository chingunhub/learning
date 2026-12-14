import { frame } from './src/frame.js';
import { player } from './src/settle.js';

// Each seat clears four at the same instant. Reverse the turns.
const seats = [player('east', 1), player('west', 1)];
const note = { rows: 4, chain: 1, combo: 1, spin: 'none' };
const turns = [
  { from: 1, to: 0, note },
  { from: 0, to: 1, note },
];
console.log(frame(seats, turns, 500));
console.log(seats.map(s => s.pending));
