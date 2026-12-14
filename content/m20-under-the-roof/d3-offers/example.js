import { offers } from './src/offers.js';
import { scene } from './cpu/scenarios.js';

// Start with one landing, then let the pocket add a second.
const view = { ...scene(1), canHold: false, hold: null, next: ['S'] };
const straight = (grid, piece) => [{ piece, moves: ['drop'] }];
const choices = offers(view, straight);
console.log(choices?.map(m => [m.moves, m.cleared, m.perfect]));
