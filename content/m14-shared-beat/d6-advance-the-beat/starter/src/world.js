import { propose } from './intent.js';
import { resolve } from './resolve.js';
import { openChannels } from './signals.js';

export function makeWorld(room, echoes = 0) {
  // TODO: Give each echo and the live player a starting position.
  return { actors: [room.spawn], crates: room.crates.slice(), tick: 0, won: false };
}

export function stepWorld(room, world, commands) {
  // TODO: Read the plates, collect plans and resolve the beat together.
  return world;
}
