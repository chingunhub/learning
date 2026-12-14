import { turnOptions } from './src/options.js';
import { createGrid } from './engine/grid.js';
import { createPiece } from './engine/pieces.js';

const view = {
  grid: createGrid(), piece: createPiece('L'),
  next: ['O', 'S'], hold: 'T', canHold: true,
};
const [keep, swap] = turnOptions(view);
console.log([keep.next, swap.piece.type, swap.hold, swap.next]);
