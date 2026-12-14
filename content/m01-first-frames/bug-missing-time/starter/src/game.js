import { DROP_INTERVAL } from './config.js';
import { createGrid } from './grid.js';
import { createPiece } from './pieces.js';

export function createGame() {
  return {
    grid: createGrid(),
    piece: createPiece('T'),
    dropTimer: 0,
    dropInterval: DROP_INTERVAL,
  };
}

export function update(game, dt) {
  game.dropTimer += dt;
  while (game.dropTimer >= game.dropInterval) {
    game.dropTimer = 0;
    game.piece.row += 1;
  }
}
