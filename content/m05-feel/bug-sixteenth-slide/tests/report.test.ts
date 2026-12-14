import { createGame, update, tryMove } from '../src/game.js';
import { createPiece } from '../src/pieces.js';
import { MAX_LOCK_RESETS } from '../src/config.js';
import { expect } from 'expect';

test(
  'Report · One slide too many',
  () => {
    const game = createGame(() => 0.2);
    game.piece = createPiece('O');
    game.piece.row = 18;
    game.lockResets = MAX_LOCK_RESETS - 1;
    update(game, 100);
    const left = tryMove(game, 0, -1);
    const afterLeft = game.lockTimer;
    update(game, 100);
    const right = tryMove(game, 0, 1);
    expect([left, afterLeft, right, game.lockResets, game.lockTimer]).toEqual([
      true,
      0,
      true,
      MAX_LOCK_RESETS,
      100,
    ]);
  },
  { hint: 'Separate permission to move from permission to restart a countdown.' },
);
