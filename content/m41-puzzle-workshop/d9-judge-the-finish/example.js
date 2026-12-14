import { hit, judge } from './src/judge.js';

const rows = [...Array(7).fill('..........'), '###....###'];
const puzzle = { goal: 'perfect', queue: 'I', rows };
const tape = { start: { seed: 4, puzzle }, frames: 5, events: [{ frame: 3, key: 'X' }] };
console.log(hit('spin', { rows: 2, type: 'T', spin: 'mini' }));
console.log(judge(tape));
