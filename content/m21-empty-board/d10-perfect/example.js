import { perfect } from './src/perfect.js';
import { scene } from './cpu/scenarios.js';
import { offers } from './src/offers.js';
import { straightDrops } from './cpu/straight.js';

// Is the bot willing to take a clear with no search budget?
const view = { ...scene(1), canHold: false, hold: null, next: ['S'] };
const roots = offers(view, straightDrops);
const pick = perfect(view, roots, 0);
console.log(pick?.reason, pick?.moves);
