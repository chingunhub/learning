import { choose } from './src/choose.js';
import { scene } from './cpu/scenarios.js';

// Try 'adaptive' for the very same position.
const view = { ...scene(1), canHold: false, hold: null, next: ['S'] };
const decision = choose(view, 'perfect', { searches: 0 });
console.log(decision?.style, decision?.reason, decision?.work);
