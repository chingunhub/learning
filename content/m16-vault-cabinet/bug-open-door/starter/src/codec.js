import { parseRoom } from './room.js';
import { createSession, recordBeat, sealLoop } from './session.js';
import { isCommand } from './vaults.js';

export function encodeReplay(levelId, session) {
  return JSON.stringify({ v: 1, level: levelId, tapes: session.tapes, track: session.track });
}

export function loadReplay(level, text) {
  if (typeof text !== 'string') return null;
  let data;
  try {
    data = JSON.parse(text);
  } catch {
    return null;
  }
  if (!data || data.v !== 1 || data.level !== level.id || !Array.isArray(data.tapes)) return null;
  if (data.tapes.length > level.slots) return null;
  const valid = (s) => typeof s === 'string' && s.length < level.limit && [...s].every(isCommand);
  if (!valid(data.track) || !data.tapes.every((tape) => valid(tape) && tape.length > 0))
    return null;
  const room = parseRoom(level.rows);
  if (!room) return null;
  let session = createSession(room, level);
  for (const tape of data.tapes) {
    for (const input of tape) session = recordBeat(session, input);
    if (session.world.won) return null;
    session = sealLoop(session);
  }
  for (const input of data.track) session = recordBeat(session, input);
  return session.track.length === data.track.length ? session : null;
}
