import { expect } from 'expect';
import { parseRoom } from '../src/room.js';
import { commandsAt, replay } from '../src/replay.js';
const room = parseRoom(['#a..@A.E#']);
test(
  'sample the same zero-based slot on every tape and put live last',
  () => {
    const tapes = Object.freeze(['LR', 'D', '']);
    expect(commandsAt(tapes, 0, 'U')).toEqual(['L', 'D', '.', 'U']);
    expect(commandsAt(tapes, 1, '.')).toEqual(['R', '.', '.', '.']);
    expect(commandsAt(tapes, 8, 'R')).toEqual(['.', '.', '.', 'R']);
  },
  { hint: 'Read tape[beat]. A missing character waits and the last entry always belongs to the live actor.' },
);
test(
  'no live beats leaves every echo at spawn',
  () => {
    expect(replay(room, ['LLL', 'RR'], '')).toEqual({ actors: [4, 4, 4], crates: [], tick: 0, won: false });
  },
  { hint: 'Create the cast at the origin. Only the live track determines how many world ticks to execute.' },
);
test(
  'a completed tape holds its plate through later live inputs',
  () => {
    expect(replay(room, ['LLL'], 'RRR').actors).toEqual([1, 4]);
    expect(replay(room, ['LLL'], 'RRRRRR')).toEqual({ actors: [1, 7], crates: [], tick: 6, won: true });
  },
  { hint: 'The first three right inputs hit a closed door. All three consume time.' },
);
test(
  'recorded inputs encounter the doors in this run',
  () => {
    expect(replay(room, ['...RR'], '.....').actors).toEqual([4, 4]);
    expect(replay(room, ['LLL', '...RR'], '.....').actors).toEqual([1, 6, 4]);
  },
  {
    hint: 'Pass commands through stepWorld on this world. A recording cannot store a guaranteed destination.',
  },
);
test(
  'replaying an identical tape is repeatable and stops at a winning beat',
  () => {
    const r = parseRoom(['@$..', '...E']),
      tapes = Object.freeze([]),
      track = 'RRDRLLL';
    const one = replay(r, tapes, track);
    expect(one.won).toBe(true);
    expect(one.tick).toBe(4);
    const again = replay(r, tapes, track);
    expect(again).toEqual(one);
    if (!Object.isFrozen(one.crates)) expect(again.crates).not.toBe(one.crates);
    expect(again.crates).not.toBe(r.crates);
    expect(r.crates).toEqual([1]);
  },
  { hint: 'Begin with a fresh world each time. Ignore trailing controls after the live actor has won.' },
);
