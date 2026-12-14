import { rules } from './src/safety.js';

export function steward(api) {
  const { data, profile, players, save } = api.league;
  const book = (data.safety ??= { host: null, blocks: [], reports: [], muted: [] });
  const policy = rules(book);
  const blocked = (a, b) => !!policy?.blocked(a, b);
  api.forbidden = (a, b) => blocked(profile(a)?.name, profile(b)?.name);
  api.hidden = blocked;
  api.silenced = (name) => book.muted.includes(name);
  const reply = (client, text) => api.send(client, { kind: 'action', text });
  return {
    signed(client, player) {
      // First registration in this local class. No platform privileges.
      if (!book.host) {
        book.host = player.name;
        save();
      }
    },
    compatible(a, b) {
      return !api.forbidden(a.id, b.id);
    },
    packet(client, p) {
      if (!['block', 'report', 'resolve', 'restoreVoice'].includes(p.kind)) return false;
      const player = profile(client.id);
      if (!player) return true;
      const who = player.name;
      let ok = false;
      if (p.kind === 'block' && typeof p.name === 'string') {
        const other = players.get(p.name.toLowerCase());
        if (other) {
          ok = policy?.block(who, other.name, p.on);
          if (ok && p.on) api.notify('blocked', client.id, api.league.playerId(other.name));
        }
      }
      if (p.kind === 'report') {
        const post = api.visible(client.id).find((entry) => entry.id === p.id);
        ok = policy?.report(who, post);
      }
      if (p.kind === 'resolve') ok = policy?.resolve(who, p.id, p.choice);
      if (p.kind === 'restoreVoice') ok = policy?.restore(who, p.name);
      if (ok) save();
      reply(
        client,
        ok
          ? p.kind === 'report'
            ? 'Sent to the local host.'
            : 'Updated.'
          : 'Unavailable, already handled or not allowed.',
      );
      api.publish();
      return true;
    },
    view(client, room, state) {
      const who = profile(client.id)?.name;
      if (!who || room?.phase === 'live') return;
      const local = who === book.host;
      state.safety = {
        local,
        muted: api.silenced(who),
        own: book.blocks.filter(([a]) => a === who).map(([, b]) => b),
        reports: local ? book.reports : [],
        restricted: local ? book.muted : [],
      };
      if (state.league)
        for (const row of state.league) {
          if (blocked(who, row.name)) row.status = 'Unavailable';
        }
    },
  };
}
