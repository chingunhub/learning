import { speed } from './src/speed.js';
import { offers } from './src/offers.js';
import { createPiece } from './engine/pieces.js';
import { boardFrom } from './cpu/scenarios.js';

const view = {
  grid: boardFrom(['.....#....', '#####...##', '######.###']),
  piece: createPiece('O'), next: ['I', 'J', 'S'],
  hold: 'T', canHold: true, incoming: 0,
};
const legal = offers(view);
const stack = legal.find(move => move.piece.type === 'O');
const spin = legal.find(move => move.spin === 'full' && move.cleared === 2);
const choices = [stack, spin];
const decision = speed(view, choices, 0);
console.log([decision.reason, decision.moves[0], decision.cleared]);
