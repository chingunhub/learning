import { tempo, schedule } from './src/rhythm.js';

// Hold the random roll constant. Try a different style.
const duration = tempo(2, 'speed', 0.5);
const moves = ['left', 'cw', 'down', 'drop'];
console.log(duration, schedule(moves, 300, duration));
