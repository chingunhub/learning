import { parseRoom } from './src/room.js';
import { openChannels } from './src/signals.js';

// Does the actor alone satisfy both plates?
const room = parseRoom(['@aaAE']);
const state = { actors: [1], crates: [] };
console.log(openChannels(room, state));
state.crates.push(2);
console.log(openChannels(room, state));
