import { createGame, update } from './src/game.js';
import { handleKey } from './src/input.js';

// Compare the immediate move with the first repeat.
const game = createGame(() => 0.55);
handleKey(game, 'ArrowLeft');
console.log(game.piece.col);
update(game, 200);
console.log(game.piece.col, game.moveTimer);
