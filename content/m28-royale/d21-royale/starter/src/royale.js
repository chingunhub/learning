import { roster } from './roster.js';
import { control } from './pilot.js';
import { step } from './duel.js';
import { aim } from './target.js';

export function arena(teams, seed, zone = true) {
  // TODO: Build the roster and add the initial driver, policy and finish fields.
}

export function steer(match, index) {
  // TODO: Move local control without moving the boards.
  return false;
}

export function tick(match, dt, key, ask) {
  // TODO: Tick the entire match, then freeze all new results together.
  return [];
}
