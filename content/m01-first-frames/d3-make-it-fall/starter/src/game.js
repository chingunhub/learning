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
  // TODO: save dt up in game.dropTimer.
  // Each time it holds a whole game.dropInterval, pay for one drop:
  // the piece moves down a row, and what's left stays in the timer.
}
