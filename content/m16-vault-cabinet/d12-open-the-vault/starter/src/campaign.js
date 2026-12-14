import { encodeReplay, loadReplay } from './codec.js';
import { undo } from './history.js';
import { parseRoom } from './room.js';
import { createSession, recordBeat, sealLoop } from './session.js';

export function createCampaign(levels, saved = {}) {
  // TODO: Restore valid best runs from the saved recordings.
  return { levels, index: 0, best: {}, session: createSession(parseRoom(levels[0].rows), levels[0]) };
}

export function visit(game, index) {
  // TODO: Check the room is available before starting a fresh session.
  return game;
}

export function act(game, action) {
  // TODO: Run one command and keep the better recording when the room is solved.
  return game;
}
