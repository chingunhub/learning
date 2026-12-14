import { update } from '../engine/game.js';
import { applyKey, collect, finished, STEP } from './rules.js';

export function drive(world, key) {
  // TODO Ignore a finished game. Apply the key, advance time only with world.autoFall and collect any landing.
}
