import { roster } from '../modes/roster.js';
import { prepare } from '../modes/rehearse.js';
import { step } from '../modes/duel.js';

export const tickMs = 20;

export function round(room, seed) {
  const teams = room.players.map((p, i) => ({
    id: p.id,
    face: i === 0 ? 'master' : 'perfect',
    human: true,
  }));
  const match = roster(teams, seed, room.rule === 'Zone');
  if (room.rule === 'Crossfire') {
    for (const seat of match.seats) prepare(seat.game, 'Four');
  }
  return { match, carry: 0, ticks: 0 };
}

export function advance(world, elapsed, read = () => [], done = () => {}) {
  const hits = [];
  if (world.match.outcome || !(elapsed > 0) || !Number.isFinite(elapsed)) return hits;
  world.carry += Math.min(200, elapsed);
  while (world.carry >= tickMs && !world.match.outcome) {
    world.carry -= tickMs;
    world.ticks++;
    const keys = read(world.ticks);
    const events = step(world.match, tickMs, keys);
    hits.push(...events);
    done(world.ticks, events);
  }
  return hits;
}
