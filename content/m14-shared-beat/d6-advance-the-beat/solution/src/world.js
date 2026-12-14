import { propose } from './intent.js';
import { resolve } from './resolve.js';
import { openChannels } from './signals.js';

export function makeWorld(room, echoes = 0) {
  return { actors: Array(echoes + 1).fill(room.spawn), crates: room.crates.slice(), tick: 0, won: false };
}

export function stepWorld(room, world, commands) {
  if (world.won) return world;
  const open = openChannels(room, world);
  const plans = world.actors.map((_, i) => propose(room, world, i, commands[i] ?? '.', open));
  const next = resolve(world, plans);
  return { ...next, tick: world.tick + 1, won: next.actors.at(-1) === room.exit };
}
