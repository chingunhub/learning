import { createGame, update, tryMove } from './src/game.js';
import { createPiece } from './src/pieces.js';

// Slide just before the lock deadline. Which timer changes?
const game = createGame(() => 0.2);
game.piece = createPiece('O');
game.piece.row = 18;
update(game, 490);
tryMove(game, 0, -1);
update(game, 20);
console.log(game.lockTimer, game.lockResets);
