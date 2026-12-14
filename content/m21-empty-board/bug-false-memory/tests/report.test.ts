import { stateKey } from '../src/memo.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
import { expect } from 'expect';

test(
  'Report · Perfect remembers the wrong future',
  () => {
    const view = {
      grid: boardFrom(['######....']).slice(-2),
      piece: createPiece('O'),
      next: ['T'],
      hold: 'I',
      canHold: false,
    };
    const first = stateKey(view, 1);
    const second = stateKey({ ...view, canHold: true }, 1);
    expect(first === second).toEqual(false);
  },
  { hint: 'A good key describes future choices. A screenshot misses some of those choices.' },
);
