import { readTurn, seededGame, playInputs } from '../cpu/turn.js';
import { isEmptyGrid } from '../engine/grid.js';
import { choose } from './choose.js';

export function entrant(face, seed) {
  // TODO: the viewer needs a game before you run the first turn.
  return { face, game: seededGame(seed) };
}

export function tick(run, decide = choose) {
  // TODO: give one player a view. Measure what the engine actually did.
  return false;
}

export function order(entries, metric = 'score') {
  // TODO: rank a copy.
  return entries;
}
