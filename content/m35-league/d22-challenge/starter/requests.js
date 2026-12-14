import { offers } from './src/challenge.js';

export function requests(api) {
  const desk = offers();
  const { profile, session, playerId, ranked, busy, notice } = api.league;
  const allowed = (a, b) =>
    !!(
      profile(a) &&
      profile(b) &&
      session(a) &&
      session(b) &&
      !busy(a) &&
      !busy(b) &&
      api.forbidden?.(a, b) !== true
    );
  const clear = (id) => desk?.clear(id);
  return {
    close: (client) => clear(client.id),
    signout: clear,
    blocked(a, b) {
      clear(a);
      if (b) clear(b);
    },
    pair: (room) => room.players.forEach((p) => clear(p.id)),
    before(client, command) {
      if (command.kind === 'join') clear(client.id);
    },
    packet(client, p) {
      const id = client.id;
      if (p.kind === 'invite') {
        const other = playerId(p.name);
        if (!other || !desk?.offer(id, other, api.now(), allowed))
          notice(client, 'No invitation sent. Check both players are available.');
        api.publish();
        return true;
      }
      if (p.kind === 'answer') {
        const pair = desk?.answer(id, p.key, p.yes, api.now(), allowed);
        if (pair) {
          // A private code outside the public input alphabet reserves these
          // two players for each other even if others are in the queue.
          const code = '!' + crypto.randomUUID();
          for (const player of pair) {
            ranked.delete(player);
            api.game.handle(player, { kind: 'join', name: profile(player).name, code });
          }
          api.notify('invited', pair);
        } else if (p.yes === true) notice(client, 'That invitation is no longer available.');
        api.publish();
        return true;
      }
      return false;
    },
    view(client, room, state) {
      if (!profile(client.id) || state.phase !== 'idle') return;
      const now = api.now();
      state.offers =
        desk?.list(client.id, now).map((o) => ({
          key: o.key,
          from: profile(o.from)?.name,
          to: profile(o.to)?.name,
          seconds: Math.ceil((o.until - now) / 1000),
        })) ?? [];
    },
  };
}
