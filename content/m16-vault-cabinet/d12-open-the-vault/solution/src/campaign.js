import { encodeReplay, loadReplay } from './codec.js';
import { undo } from './history.js';
import { parseRoom } from './room.js';
import { createSession, recordBeat, sealLoop } from './session.js';

function fresh(level) {
  return createSession(parseRoom(level.rows), level);
}
function score(level, session) {
  return {
    echoes: session.tapes.length,
    beats: session.tapes.reduce((sum, tape) => sum + tape.length, session.track.length),
    text: encodeReplay(level.id, session),
  };
}
export function createCampaign(levels, saved = {}) {
  const best = {};
  for (const level of levels) {
    const restored = loadReplay(level, saved?.[level.id]);
    if (restored?.world.won) best[level.id] = score(level, restored);
  }
  return { levels, index: 0, session: fresh(levels[0]), best };
}

export function visit(game, index) {
  if (!Number.isInteger(index) || index < 0 || index >= game.levels.length) return game;
  if (game.levels.slice(0, index).some((level) => !game.best[level.id])) return game;
  return { ...game, index, session: fresh(game.levels[index]) };
}

export function act(game, action) {
  const level = game.levels[game.index];
  let session;
  if (action === 'restart') session = fresh(level);
  else if (action === 'rewind') session = sealLoop(game.session);
  else if (action === 'undo') session = undo(game.session);
  else session = recordBeat(game.session, action);
  if (session === game.session) return game;
  let best = game.best;
  if (session.world.won) {
    const current = score(level, session);
    const old = best[level.id];
    if (!old || current.echoes < old.echoes || (current.echoes === old.echoes && current.beats < old.beats))
      best = { ...best, [level.id]: current };
  }
  return { ...game, session, best };
}
