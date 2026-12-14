import { expect } from 'expect';
import { branch } from '../src/edit.js';

test(
  'Report · The borrowed future',
  () => {
    const tape = {
      start: { seed: 8, puzzle: null },
      frames: 5,
      events: [
        { frame: 1, key: 'C' },
        { frame: 4, key: 'X' },
      ],
    };
    const before = branch(tape, 3);
    expect([before.frames, before.events.length, branch(tape, 4).events.length]).toEqual([3, 1, 2]);
    expect(branch(tape, 0).events).toEqual([]);
    expect(tape.events).toHaveLength(2);
  },
  { hint: 'Find the last frame that both runs are allowed to share.' },
);
