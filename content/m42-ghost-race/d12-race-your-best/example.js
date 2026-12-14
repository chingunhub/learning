import { race } from './src/race.js';

const puzzle = { goal: 'perfect', queue: 'I', rows: [...Array(7).fill('..........'), '###....###'] };
const watch = race({ start: { seed: 1, puzzle }, frames: 3, events: [{ frame: 3, key: 'X' }] });
for (const frame of [1, 3, 2]) console.log(frame, watch(frame, 2).winner);
