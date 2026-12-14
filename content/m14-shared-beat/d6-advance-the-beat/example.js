import { parseRoom } from './src/room.js';
import { makeWorld, stepWorld } from './src/world.js';

// At what point in a beat can a plate open its door?
const room = parseRoom(['a@AE']);
const first = makeWorld(room, 1);
if (first) {
  const second = stepWorld(room, first, ['L', 'R']);
  if (second) console.log(stepWorld(room, second, ['.', 'R']));
}
