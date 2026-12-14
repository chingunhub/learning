import { update } from '../engine/game.js';
import { collides } from '../engine/collision.js';
import { rescue } from '../studio/headroom.js';
import { power } from './power.js';

function checkSpawn(game) {
  game.over = collides(game.grid, game.piece);
  if (game.over) rescue(game);
  if (!game.over && game.entryTimer !== null) update(game, 0);
}

export function freeze(zone, game, note) {
  // TODO: save the rows in the bank, then change only the live well.
  return zone;
}

export function thaw(game, fresh = false) {
  // TODO: restore 20 rows. Is the active piece already moving?
}
