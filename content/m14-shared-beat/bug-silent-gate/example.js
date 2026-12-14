import { parseRoom } from './src/room.js';
import { openChannels } from './src/signals.js';

const room = parseRoom(['@aaAE']);
const two = openChannels(room, { actors: [1, 2], crates: [] });
const mixed = openChannels(room, { actors: [1], crates: [2] });
console.log([two, mixed]);
