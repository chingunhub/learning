import { parseRoom } from './src/room.js';
import { destination } from './src/walk.js';

const room = parseRoom(['..@', '..E']);
const right = destination(room, 2, 'R');
const down = destination(room, 2, 'D');
const left = destination(room, 3, 'L');
console.log([right, down, left]);
