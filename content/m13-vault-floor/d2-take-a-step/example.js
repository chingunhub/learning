import { parseRoom } from './src/room.js';
import { destination } from './src/walk.js';

// Compare the same move with the door closed and open.
const room = parseRoom(['@AE']);
const cell = room.spawn;
console.log(destination(room, cell, 'R'));
console.log(destination(room, cell, 'R', ['a']));
