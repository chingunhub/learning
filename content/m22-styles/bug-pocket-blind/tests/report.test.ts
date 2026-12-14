import { speed } from '../src/speed.js';
import { offers } from '../src/offers.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
import { expect } from 'expect';

test(
  'Report · Speed Demon ignores a held T',
  () => {
    const view = {
      grid: boardFrom(['.....#....', '#####...##', '######.###']),
      piece: createPiece('O'),
      next: ['I', 'J', 'S'],
      hold: 'T',
      canHold: true,
      incoming: 0,
    };
    const legal = offers(view);
    const stack = legal.find((move) => move.piece.type === 'O');
    const spin = legal.find((move) => move.spin === 'full' && move.cleared === 2);
    const choices = [stack, spin];
    const decision = speed(view, choices, 0);
    expect([decision.reason, decision.moves[0], decision.cleared]).toEqual(['spin', 'hold', 2]);
  },
  { hint: 'The active piece and the one that actually lands can differ.' },
);
