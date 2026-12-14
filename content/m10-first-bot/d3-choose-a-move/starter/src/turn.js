import {
  createGame,
  gameState,
  hardDrop,
  holdPiece,
  startGame,
  takeEvents,
  tryMove,
  tryRotate,
  update,
} from '../engine/game.js';
import { createRandom } from '../engine/random.js';

export function seededGame(seed) {
  const game = createGame(createRandom(seed));
  startGame(game);
  return game;
}

// Exactly the information on the two-well display. A strategy can scribble on its own copy.
export function readTurn(game) {
  return {
    grid: game.grid.map((row) => row.slice()),
    piece: { ...game.piece, shape: game.piece.shape.map((row) => row.slice()) },
    hold: game.hold,
    canHold: game.canHold,
    next: game.queue.slice(0, 2),
  };
}

export const STEPS = ['left', 'right', 'cw', 'ccw', 'half', 'down'];

export function move(game, input) {
  switch (input) {
    case 'left':
      return tryMove(game, 0, -1);
    case 'right':
      return tryMove(game, 0, 1);
    case 'down':
      return tryMove(game, 1, 0);
    case 'cw':
      return tryRotate(game, 1);
    case 'ccw':
      return tryRotate(game, -1);
    case 'half':
      return tryRotate(game, 2);
    default:
      return false;
  }
}

// tryMove and tryRotate replace the pose on success. Neither changes any well cell.
export function afterInput(grid, piece, input) {
  const scratch = { grid, piece, lockTimer: 0, lockResets: 0 };
  return move(scratch, input) ? scratch.piece : null;
}

// The arena advances one turn on demand. Finish both animation phases without ticking gravity.
export function settle(game) {
  if (gameState(game) === 'clearing') update(game, game.clearDelay);
  if (gameState(game) === 'entering') update(game, game.entryDelay);
  takeEvents(game);
}

// Accept only a sequence ending in one drop. A refused movement stops the replay.
export function playInputs(game, moves) {
  if (gameState(game) !== 'playing' || !Array.isArray(moves) || moves.at(-1) !== 'drop') return false;
  for (const input of moves.slice(0, -1)) {
    const ok = input === 'hold' ? holdPiece(game) : move(game, input);
    if (!ok || game.over) return false;
  }
  hardDrop(game);
  settle(game);
  return true;
}
