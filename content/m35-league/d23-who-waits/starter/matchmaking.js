import { pairRanked, radius } from './src/ladder.js';

export function matchmaking(api) {
  const { ranked, profile, busy } = api.league;
  const line = new Map();
  const allowed = (a, b) => !api.forbidden?.(a, b);
  const remove = (id) => line.delete(id);
  const dispatch = api.dispatch;
  api.enrolled = (id) => line.has(id);
  api.dispatch = (id, command) => {
    if (command.kind === 'leave') remove(id);
    else if (line.has(id)) return false;
    if (command.kind !== 'join' || !ranked.has(id)) return dispatch(id, command);
    if (!profile(id) || busy(id)) return false;
    line.set(id, { id, since: api.now(), rating: profile(id).rating });
    return true;
  };
  let previous = -Infinity;
  return {
    close(client) {
      remove(client.id);
    },
    signout: remove,
    beforeTick(now) {
      if (line.size < 2 || now - previous < 250) return;
      previous = now;
      const pair = pairRanked([...line.values()], now, allowed);
      if (!pair || pair.length !== 2 || pair[0] === pair[1] || !pair.every((id) => line.has(id)))
        return;
      for (const id of pair) {
        remove(id);
        api.game.handle(id, { kind: 'join', name: profile(id).name, code: '' });
      }
      api.publish();
    },
    view(client, room, state) {
      const entry = line.get(client.id);
      if (!entry) return;
      const range = radius(api.now() - entry.since);
      state.phase = 'queue';
      state.place = [...line.keys()].indexOf(client.id) + 1;
      state.band = Number.isFinite(range) ? '±' + range : 'Open';
      state.list = [];
      delete state.league;
      delete state.offers;
    },
  };
}
