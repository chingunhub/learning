import { parseRoom } from './src/room.js';
import { propose } from './src/intent.js';

// Change the empty space after the crate into a wall.
const room = parseRoom(['@$.E']);
const state = { actors: [room.spawn], crates: room.crates };
const plan = propose(room, state, 0, 'R');
console.log(plan, state);
