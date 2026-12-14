import { parseRoom } from './src/room.js';

// Predict the index of the crate before the second row.
const room = parseRoom(['@..', '.$E']);
console.log(room);
