import { planTurn } from './src/plan.js';
import { createPiece } from './engine/pieces.js';

// Compare one candidate with the best three.
const grid = Array.from({ length: 5 }, () => Array(10).fill(null));
grid[4].fill('S', 2);
const view = {
  grid, piece: createPiece('O'),
  hold: null, canHold: false, next: ['T'],
};
const plan = planTurn(view, 1);
console.log(plan?.moves);
