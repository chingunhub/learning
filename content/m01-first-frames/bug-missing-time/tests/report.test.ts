import { createGame, update } from '../src/game.js';
import { expect } from 'expect';

test(
  'Report · The missing second row',
  () => {
    const game = createGame();
    const start = game.piece.row;
    const samples = [];
    for (const dt of [330, 270, 290, 110]) {
      update(game, dt);
      samples.push([game.piece.row - start, game.dropTimer]);
    }
    expect(samples).toEqual([
      [0, 330],
      [1, 100],
      [1, 390],
      [2, 0],
    ]);
  },
  { hint: 'Watch the timer just before and just after the first drop.' },
);
