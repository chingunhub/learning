import { expect } from 'expect';
import { newTape, write } from '../src/tape.js';

test(
  'Report · Eleven frames gone missing',
  () => {
    const tape = newTape({ seed: 7, puzzle: null });
    write(tape, 'L');
    for (let n = 0; n < 10; n++) write(tape, null);
    write(tape, 'X');
    for (let n = 0; n < 10; n++) write(tape, null);
    expect([tape.frames, tape.events.map((e) => e.frame)]).toEqual([22, [1, 12]]);
  },
  { hint: 'Compare elapsed time with the number of events. Can one change without the other?' },
);
