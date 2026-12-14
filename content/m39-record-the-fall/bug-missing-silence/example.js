import { newTape, write } from './src/tape.js';
const tape = newTape({ seed: 7, puzzle: null });
for (const key of ['L', null, 'X', null]) {
  write(tape, key);
  console.log(tape.frames, tape.events.length);
}
