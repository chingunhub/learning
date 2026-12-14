import { gameState, takeEvents, update } from '../engine/game.js';
import { takeCells } from './capture.js';

export function release(game) {
  const state = gameState(game);
  if (state !== 'clearing' && state !== 'entering') return null;
  const cells = takeCells(game);
  if (state === 'clearing') update(game, 0);
  if (gameState(game) === 'entering') update(game, 0);
  const [note] = takeEvents(game);
  return note ? { ...note, cells } : null;
}
