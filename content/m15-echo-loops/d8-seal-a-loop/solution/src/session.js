import { commandsAt } from './replay.js';
import { isCommand } from './vaults.js';
import { makeWorld, stepWorld } from './world.js';

export function createSession(room, { limit, slots }) {
  return { room, limit, slots, tapes: [], track: '', world: makeWorld(room) };
}

export function recordBeat(session, command) {
  if (!isCommand(command) || session.world.won || session.track.length >= session.limit) return session;
  const commands = commandsAt(session.tapes, session.track.length, command);
  return {
    ...session,
    track: session.track + command,
    world: stepWorld(session.room, session.world, commands),
  };
}

export function sealLoop(session) {
  if (!session.track || session.world.won || session.tapes.length >= session.slots) return session;
  const tapes = [...session.tapes, session.track];
  return { ...session, tapes, track: '', world: makeWorld(session.room, tapes.length) };
}
