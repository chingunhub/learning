import { box } from './src/box.js';
import { scene } from './cpu/scenarios.js';
import { offers } from './src/offers.js';
import { straightDrops } from './cpu/straight.js';

// How much of a search is needed for this finish?
const view = { ...scene(1), canHold: false, hold: null, next: ['S'] };
const roots = offers(view, straightDrops);
const choice = box(view, roots, 10);
console.log(choice?.reason, choice?.work, choice?.moves);
