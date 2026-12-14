import { stateKey } from './src/memo.js';
import { createPiece } from './engine/pieces.js';
import { boardFrom } from './cpu/scenarios.js';

const view = {
  grid: boardFrom(['######....']).slice(-2),
  piece: createPiece('O'), next: ['T'], hold: 'I', canHold: false,
};
const first = stateKey(view, 1);
const second = stateKey({ ...view, canHold: true }, 1);
console.log(first === second);
