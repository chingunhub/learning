import { finish } from './src/finish.js';
import { scene } from './cpu/scenarios.js';

// One legal square can empty this board. Try a budget of zero.
const view = { ...scene(1), canHold: false, hold: null, next: ['S'] };
const result = finish(view, 1, 1);
console.log(result?.status, result?.used);
