import { hardDrop, holdPiece, tryMove, tryRotate } from './game.js';

// Left or right has just gone down: move once now, and remember the direction for the repeats.
function startMove(game, dir) {
  tryMove(game, 0, dir);
  game.moveDir = dir;
  game.moveTimer = 0;
}

// A key has gone down. Turn it into a request; the rules in game.js decide if it happens.
export function handleKey(game, key) {
  if (key === 'ArrowLeft') startMove(game, -1);
  if (key === 'ArrowRight') startMove(game, 1);
  if (key === 'ArrowDown') {
    tryMove(game, 1, 0);
    // Soft drop is starting. Time saved up at the slow price would buy a burst of rows at the fast one.
    if (!game.softDrop) game.dropTimer = 0;
    game.softDrop = true;
  }
  if (key === 'ArrowUp' || key === 'x') tryRotate(game, 1);
  if (key === 'z') tryRotate(game, -1);
  if (key === 'c' || key === 'Shift') holdPiece(game);
  if (key === ' ') hardDrop(game); // the space bar
}

// A key has come up.
export function releaseKey(game, key) {
  // Only the key whose direction is the held one may clear it: the last key pressed wins.
  if (key === 'ArrowLeft' && game.moveDir === -1) game.moveDir = 0;
  if (key === 'ArrowRight' && game.moveDir === 1) game.moveDir = 0;
  if (key === 'ArrowDown') game.softDrop = false;
}
