import { roster } from './src/roster.js';
import { arm, control } from './src/pilot.js';

// Take over before the scheduled hard drop.
const seat = roster([{ id: 'red', face: 'wide' }], 2).seats[0];
arm(seat, { moves: ['left', 'drop'], style: 'wide' }, 0, 0.5);
console.log(seat.version, seat.program);
control(seat, true);
console.log(seat.version, seat.program);
