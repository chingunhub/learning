import { wide } from './src/wide.js';
import { boardFrom } from './cpu/scenarios.js';
import { createPiece } from './engine/pieces.js';
import { offers } from './src/offers.js';
import { straightDrops } from './cpu/straight.js';

// Too early to spend? Change the target from 12 to 2.
const grid = boardFrom(['######....', '######....', '#########.']);
const view = { grid, piece: createPiece('I'), next: ['J'] };
const roots = offers(view, straightDrops);
const pick = wide(view, roots, 12);
console.log(pick?.reason, pick?.moves);
