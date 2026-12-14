import { prepare } from './fixtures.js';
import { hardDrop, gameState } from './engine/game.js';
import { release } from './src/resolve.js';

// Read the phase on either side of release.
const game = prepare('Perfect', false, 1);
hardDrop(game);
console.log(gameState(game));
const cue = release(game);
console.log(gameState(game), cue?.cells.length);
