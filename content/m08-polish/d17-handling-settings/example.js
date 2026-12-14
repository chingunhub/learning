import { createGame, startGame, update } from './src/game.js';

// Try zero once your instant slide has its own branch.
// Can you explain why the old loop needs a positive interval?
const game = createGame(() => 0.6);
startGame(game);
game.moveDir = -1;
game.repeatDelay = 150;
game.repeatInterval = 40;
update(game, 241);
console.log(game.piece.col, game.moveTimer);
