import { gameState, hardDrop, holdPiece, startGame, togglePause, tryMove, tryRotate } from './game.js';

// Left or right has just gone down: move once now, and remember the direction for the repeats.
function startMove(game, dir) {
  tryMove(game, 0, dir);
  game.moveDir = dir;
  game.moveTimer = 0;
}

// A key has gone down between pieces. Remember what it asks for; move nothing.
function bufferKey(game, key) {
  // Held keys: record that they are down, as usual, without the move.
  if (key === 'ArrowLeft' || key === 'ArrowRight') {
    game.moveDir = key === 'ArrowLeft' ? -1 : 1;
    game.moveTimer = 0;
  }
  if (key === 'ArrowDown') game.softDrop = true;
  // One-off requests: write them down for the piece that is about to enter. The last turn wins.
  if (key === 'ArrowUp' || key === 'x') game.buffer.turn = 1;
  if (key === 'z') game.buffer.turn = -1;
  if (key === 'a') game.buffer.turn = 2;
  if (key === 'c' || key === 'Shift') game.buffer.hold = true;
}

// A key has gone down. Turn it into a request; the rules in game.js decide if it happens.
export function handleKey(game, key) {
  // These two work in any state. The functions themselves decide whether anything happens.
  if (key === 'Enter') startGame(game);
  if (key === 'p' || key === 'Escape') togglePause(game);
  const state = gameState(game);
  // Between pieces nothing can be moved, and nothing the player asks for is thrown away.
  if (state === 'clearing' || state === 'entering') {
    bufferKey(game, key);
    return;
  }
  // Every other key belongs to a game that is being played.
  if (state !== 'playing') return;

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
  if (key === 'a') tryRotate(game, 2); // a half turn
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
