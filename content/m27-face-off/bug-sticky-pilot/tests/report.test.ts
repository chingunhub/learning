import { roster } from '../src/roster.js';
import { arm, control } from '../src/pilot.js';
import { expect } from 'expect';

test(
  'Report · The ghost of a move',
  () => {
    const seat = roster([{ id: 'red', face: 'wide' }], 2).seats[0];
    const version = seat.version;
    arm(seat, { moves: ['left', 'drop'], style: 'wide' }, 0, 0.5);
    control(seat, true);
    const during = seat.program;
    control(seat, false);
    expect([during, seat.program, seat.version - version]).toEqual([null, null, 2]);
  },
  { hint: 'Changing who controls the seat and cancelling old decisions are two jobs.' },
);
