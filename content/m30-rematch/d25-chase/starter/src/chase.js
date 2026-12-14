import { rootState, children, options } from './future.js';
import { pocket } from './pocket.js';
import { offers } from './offers.js';
import { skySearch } from './budget.js';
import { createPiece } from '../engine/pieces.js';

export function prove(rows, height, size) {
  // TODO: Turn the forecast into a real grid and check the last rotation.
}

export function chase(view, roots, size, depth = 5, width = 14) {
  // TODO: Remember the real first move of each branch.
  // TODO: Scan a level, try real spins and expand the best distinct parents.
  return null;
}
