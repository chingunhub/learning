import { createGame, startGame, update } from '../src/game.js';
import { createPiece } from '../src/pieces.js';
import { expect } from 'expect';

test(
  'Report · The turn that plays twice',
  () => {
    const game = createGame(() => 0.5);
    startGame(game);
    game.buffer.turn = 1;
    const turns = [];
    for (let i = 0; i < 2; i++) {
      game.piece = createPiece('T');
      game.entryTimer = 0;
      update(game, game.entryDelay);
      turns.push(game.piece.rotation);
    }
    expect(turns).toEqual([1, 0]);
  },
  { hint: 'Check both the orientation and the request still waiting after the first arrival.' },
);
