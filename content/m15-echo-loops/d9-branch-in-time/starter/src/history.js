import { replay } from './replay.js';

export function seek(session, beat) {
  // TODO: Rebuild the world at the chosen beat without changing the tapes.
  return session.world;
}

export function branchAt(session, beat) {
  // TODO: Start a new history at the chosen beat.
  return session;
}

export function undo(session) {
  // TODO: Undo a beat or reopen the most recently sealed tape.
  return session;
}
