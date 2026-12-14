import { replay } from './replay.js';

function prefix(session, beat) {
  return session.track.slice(0, Math.max(0, Math.min(beat, session.track.length)));
}

export function seek(session, beat) {
  return replay(session.room, session.tapes, prefix(session, beat));
}

export function branchAt(session, beat) {
  const track = prefix(session, beat);
  return { ...session, track, world: replay(session.room, session.tapes, track) };
}

export function undo(session) {
  if (session.track.length) return branchAt(session, session.track.length - 1);
  if (!session.tapes.length) return session;
  const track = session.tapes.at(-1);
  const tapes = session.tapes.slice(0, -1);
  return { ...session, track, tapes, world: replay(session.room, tapes, track) };
}
