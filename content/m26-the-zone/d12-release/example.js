import { emptyZone } from './src/charge.js';
import { press } from './src/zone.js';

// Press twice. Which change waits for the next update?
const seat = { game: { over: false }, zone: emptyZone(13), release: false };
press(seat, 200);
console.log(seat);
press(seat, 600);
console.log(seat);
