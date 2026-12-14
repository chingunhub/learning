import { roster } from './src/roster.js';
import { arm, control } from './src/pilot.js';

const seat = roster([{ id: 'red', face: 'wide' }], 2).seats[0];
const version = seat.version;
arm(seat, { moves: ['left', 'drop'], style: 'wide' }, 0, 0.5);
control(seat, true);
const during = seat.program;
control(seat, false);
console.log([during, seat.program, seat.version - version]);
