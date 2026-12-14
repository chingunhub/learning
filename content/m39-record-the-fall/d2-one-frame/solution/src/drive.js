import { update } from '../engine/game.js';
import { applyKey, collect, finished, STEP } from './rules.js';

export function drive(world, key) {
  if (finished(world)) return;
  if (key !== null) applyKey(world, key);
  if (world.autoFall) update(world.game, STEP);
  collect(world);
}
