import { stackValue, masterValue } from './src/master.js';

// One board, two ways to get there.
const stats = { heights: [2, 1, 2], height: 5, holes: 0, bumpiness: 2 };
const move = { piece: { type: 'T' }, stats, cleared: 2, spin: 'none' };
const turn = { ...move, difficult: true, spin: 'full' };
console.log(stackValue(move), masterValue(move, 5));
console.log(stackValue(turn), masterValue(turn, 5));
