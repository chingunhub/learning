import { createGame, update } from './src/game.js';

const game = createGame();
const start = game.piece.row;
const samples = [];
for (const dt of [330, 270, 290, 110]) {
  update(game, dt);
  samples.push([game.piece.row - start, game.dropTimer]);
}
console.log(samples);
