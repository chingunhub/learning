import { collides } from './collision.js';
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

// Try to move the piece by dRow rows and dCol columns. True if it moved.
export function tryMove(game, dRow, dCol) {
  // A copy of the piece where it wants to be. The real piece hasn't moved yet.
  const moved = { ...game.piece, row: game.piece.row + dRow, col: game.piece.col + dCol };
  if (collides(game.grid, moved)) return false;
  game.piece = moved;
  return true;
}

// Move the game forward by dt milliseconds.
export function update(game, dt) {
  game.dropTimer += dt;
  // `while`, because one long frame can be worth several drops.
  while (game.dropTimer >= game.dropInterval) {
    // Subtract instead of resetting: the leftover time counts towards the next drop.
    game.dropTimer -= game.dropInterval;
    // Gravity asks like every other move, one row at a time.
    tryMove(game, 1, 0);
  }
}
