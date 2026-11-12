import { tryMove } from './game.js';

// Turn one key press into a request to move. The rules in tryMove decide if it happens.
export function handleKey(game, key) {
  if (key === 'ArrowLeft') tryMove(game, 0, -1);
  if (key === 'ArrowRight') tryMove(game, 0, 1);
  if (key === 'ArrowDown') tryMove(game, 1, 0);
}
