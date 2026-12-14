import { createGame, update } from './src/game.js';

// One slow frame. How much time will be left over?
const game = createGame();
const dt = game.dropInterval * 2 + 35;
update(game, dt);
console.log(game.piece.row, game.dropTimer);
console.assert(game.dropTimer === 35, 'Wrong leftover', game.dropTimer);
