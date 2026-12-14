import { stateKey } from './src/memo.js';
import { scene } from './cpu/scenarios.js';

// Identical board. Does the right to hold affect the key?
const view = { ...scene(1), canHold: false, hold: null, next: ['S'] };
view.grid = view.grid.slice(-3);
const a = stateKey(view, 2);
view.canHold = true;
const b = stateKey(view, 2);
console.log(a === b);
