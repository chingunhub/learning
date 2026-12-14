import { prepare } from './fixtures.js';
import { hardDrop, gameState } from './engine/game.js';
import { release } from './src/resolve.js';

const game = prepare('Perfect', false, 1);
hardDrop(game);
const note = release(game);
const again = release(game);
console.log([note.cells.length, gameState(game), again]);
