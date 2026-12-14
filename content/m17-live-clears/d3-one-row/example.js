import { prepare } from './fixtures.js';
import { inDanger, rescue } from './src/headroom.js';

// How far back can we move and still leave a visible cell?
const game = prepare('High spawn', false, 0);
console.log(inDanger(game.grid), game.piece.row);
const saved = rescue(game);
console.log(saved, game.over, game.piece.row);
