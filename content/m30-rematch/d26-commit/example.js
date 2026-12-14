import { refine } from './src/expert.js';
import { scene } from './cpu/scenarios.js';
import { offers } from './src/offers.js';
import { straightDrops } from './cpu/straight.js';

// Try a crowded board, then give the search more headroom.
const view = { ...scene(1), canHold: false, hold: null, next: ['S'] };
const roots = offers(view, straightDrops);
const build = roots.find(m => !m.perfect);
view.room = 6;
console.log(refine(view, 'perfect', roots, build)?.moves);
view.room = 15;
console.log(refine(view, 'perfect', roots, build)?.moves);
