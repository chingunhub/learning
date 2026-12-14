import { commandsAt } from './replay.js';
import { isCommand } from './vaults.js';
import { makeWorld, stepWorld } from './world.js';

export function createSession(room, rules) {
  return { room, limit: rules.limit, slots: rules.slots, tapes: [], track: '', world: makeWorld(room) };
}

export function recordBeat(session, command) {
  // TODO: Append a legal command and advance the world once.
  return session;
}

export function sealLoop(session) {
  // TODO: Turn the current track into an echo if a slot is available.
  return session;
}
