import { commandsAt } from '../src/replay.js';
import { expect } from 'expect';

test(
  'Report · An echo keeps walking',
  () => {
    const tapes = ['R', 'LU'];
    const live = 'URR';
    const frames = [];
    for (let i = 0; i < live.length; i++) {
      frames.push(commandsAt(tapes, i, live[i]).join(''));
    }
    expect(frames).toEqual(['RLU', '.UR', '..R']);
  },
  { hint: 'The first beat after the end of the short tape is the interesting one.' },
);
