import { parseRoom } from '../src/room.js';
import { destination } from '../src/walk.js';
import { expect } from 'expect';

test(
  'Report · A shortcut through the right edge',
  () => {
    const room = parseRoom(['..@', '..E']);
    const right = destination(room, 2, 'R');
    const down = destination(room, 2, 'D');
    const left = destination(room, 3, 'L');
    expect([right, down, left]).toEqual([2, 5, 3]);
  },
  { hint: 'A valid array index can still point to the wrong row.' },
);
