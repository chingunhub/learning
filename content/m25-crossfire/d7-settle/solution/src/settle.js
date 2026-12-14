import { createRandom } from '../engine/random.js';
import { field, install } from './field.js';
import { gaps, raise } from './garbage.js';
import { power } from './power.js';
import { cancel, collect } from './packets.js';

export function player(id, seed) {
  return {
    id,
    game: field(seed),
    pending: [],
    random: createRandom(seed + 709),
    gap: null,
    stats: { generated: 0, cancelled: 0, sent: 0, taken: 0 },
  };
}

export function receive(target, from, lines, ms) {
  while (lines > 0) {
    const n = Math.min(5, lines);
    target.gap = gaps(1, target.random, target.gap)[0];
    target.pending.push({ from, lines: n, gap: target.gap, at: ms + 750 });
    lines -= n;
  }
}

export function settle(seat, note, ms, amount = power(note).total, shelter = false) {
  const cut = cancel(seat.pending, amount);
  seat.pending = cut.pending;
  seat.stats.generated += amount;
  seat.stats.cancelled += cut.cancelled;

  let rise = 0;
  if (note && !note.rows && !shelter && !seat.game.over) {
    const due = collect(seat.pending, ms);
    seat.pending = due.pending;
    rise = due.holes.length;
    if (rise) install(seat.game, raise(seat.game.grid, due.holes));
    seat.stats.taken += rise;
  }
  return { outgoing: cut.outgoing, cancelled: cut.cancelled, rise };
}
