import { parseRoom } from './src/room.js';
import { soloDistance } from './src/design.js';

// How does changing the search limit change your answer?
const room = parseRoom(['@.E']);
console.log(soloDistance(room, 2));
