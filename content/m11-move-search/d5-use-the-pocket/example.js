import { turnOptions } from './src/options.js';
import { createPiece } from './engine/pieces.js';
import { createGrid } from './engine/grid.js';

// Give the pocket a piece and see if the queue still shrinks.
const view = {
  grid: createGrid(), piece: createPiece('L'),
  hold: null, next: ['O', 'S'], canHold: true,
};
const choices = turnOptions(view);
console.log(choices?.map(m => [m.piece.type, m.next]));
