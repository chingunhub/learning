import { createRandom } from '../engine/random.js';
import { field, install } from './field.js';
import { gaps, raise } from './garbage.js';
import { power } from './power.js';
import { cancel, collect } from './packets.js';

export function player(id, seed) {
  // TODO: add a separate generator, gap memory and statistics.
  return { id, game: field(seed), pending: [] };
}

export function receive(target, from, lines, ms) {
  // TODO: deliver at most five lines per hole.
}

export function settle(seat, note, ms, amount = power(note).total, shelter = false) {
  // TODO: cancel first. Only a quiet, exposed lock lets the floor move.
  return { outgoing: 0, cancelled: 0, rise: 0 };
}
