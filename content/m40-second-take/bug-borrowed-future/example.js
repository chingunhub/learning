import { branch } from './src/edit.js';
const tape = {
  start: { seed: 5, puzzle: null },
  frames: 5,
  events: [
    { frame: 1, key: 'C' },
    { frame: 4, key: 'X' },
  ],
};
const before = branch(tape, 3);
console.log(before.frames, before.events);
console.log(branch(tape, 4).events);
