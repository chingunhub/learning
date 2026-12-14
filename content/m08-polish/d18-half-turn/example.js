import { createGame, startGame } from './src/game.js';
import { handleKey } from './src/input.js';
import { createPiece } from './src/pieces.js';

// Compare a half turn with one quarter turn.
const game = createGame(() => 0.4);
startGame(game);
game.piece = createPiece('T');
handleKey(game, 'a');
console.log(game.piece.rotation, game.piece.shape);
