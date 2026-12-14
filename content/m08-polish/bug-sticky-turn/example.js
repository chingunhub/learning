import { createGame, startGame, update } from './src/game.js';
import { createPiece } from './src/pieces.js';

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
console.log(turns);
