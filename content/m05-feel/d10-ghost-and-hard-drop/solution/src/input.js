import { hardDrop, holdPiece, tryMove, tryRotate } from './game.js';

// Turn one key press into a request. The rules in game.js decide if it happens.
export function handleKey(game, key) {
  if (key === 'ArrowLeft') tryMove(game, 0, -1);
  if (key === 'ArrowRight') tryMove(game, 0, 1);
  if (key === 'ArrowDown') tryMove(game, 1, 0);
  if (key === 'ArrowUp' || key === 'x') tryRotate(game, 1);
  if (key === 'z') tryRotate(game, -1);
  if (key === 'c' || key === 'Shift') holdPiece(game);
  if (key === ' ') hardDrop(game); // the space bar
}
