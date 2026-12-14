import { commandsAt } from './src/replay.js';

const tapes = ['R', 'LU'];
const live = 'URR';
const frames = [];
for (let i = 0; i < live.length; i++) {
  frames.push(commandsAt(tapes, i, live[i]).join(''));
}
console.log(frames);
