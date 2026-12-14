import { parseRoom } from './src/room.js';
import { commandsAt, replay } from './src/replay.js';

// The echo's tape has ended. Which command replaces it?
const room = parseRoom(['a@AE']);
const tapes = ['L'];
const live = 'RRR';
console.log(commandsAt(tapes, 1, live[1]));
console.log(replay(room, tapes, live));
