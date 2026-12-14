import { prepare } from '../fixtures.js';
import { hardDrop, gameState } from '../engine/game.js';
import { release } from '../src/resolve.js';
import { expect } from 'expect';

test(
  'Report · Twenty invisible cells',
  () => {
    const game = prepare('Perfect', false, 1);
    hardDrop(game);
    const note = release(game);
    const again = release(game);
    expect([note.cells.length, gameState(game), again]).toEqual([20, 'playing', null]);
  },
  { hint: 'Trace game.clearing as well as the event queue. They have different lifetimes.' },
);
