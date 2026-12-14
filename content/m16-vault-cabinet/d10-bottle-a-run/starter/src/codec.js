import { parseRoom } from './room.js';
import { createSession, recordBeat, sealLoop } from './session.js';
import { isCommand } from './vaults.js';

export function encodeReplay(levelId, session) {
  // TODO: Store the level and the input recordings as text.
  return '';
}

export function loadReplay(level, text) {
  // TODO: Check the recording, then play the commands on a fresh copy.
  return null;
}
