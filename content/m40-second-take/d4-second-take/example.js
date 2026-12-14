import { branch, replaceKey } from './src/edit.js';

const tape = {
  start: { seed: 3, puzzle: null },
  frames: 8,
  events: [
    { frame: 2, key: 'R' },
    { frame: 7, key: 'X' },
  ],
};
const cut = branch(tape, 2);
cut.events[0].key = 'L';
console.log(cut, replaceKey(tape, 7, null));
console.log(tape.events);
