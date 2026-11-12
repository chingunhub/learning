import { DROP_INTERVAL } from './config.js';
import { createGrid } from './grid.js';
import { createPiece } from './pieces.js';

// Everything the game knows, in one object. Written for you: read it, and
// you'll add to it in later drills.
export function createGame() {
  return {
    grid: createGrid(),
    piece: createPiece('T'),
    dropTimer: 0, // milliseconds saved up towards the next drop
    dropInterval: DROP_INTERVAL, // milliseconds one drop costs
  };
}

// Move the game forward by dt milliseconds.
export function update(game, dt) {
  game.dropTimer += dt;
  // `while`, because one long frame can be worth several drops.
  while (game.dropTimer >= game.dropInterval) {
    // Subtract instead of resetting: the leftover time counts towards the next drop.
    game.dropTimer -= game.dropInterval;
    game.piece.row += 1;
  }
}
