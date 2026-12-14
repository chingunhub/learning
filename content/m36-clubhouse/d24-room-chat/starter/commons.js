// The server decides who can speak and which feed belongs to this view.
// Public messages last for this preview server. Room posts stay in the room.
import { tidy, feed } from './src/text.js';

export function commons(api) {
  const { profile, busy } = api.league;
  const channel = (place) => ({ place, scope: crypto.randomUUID(), log: feed() });
  const common = channel('Lobby');
  function current(id) {
    if (!profile(id)) return null;
    const room = api.room(id);
    if (!room) return busy(id) ? null : common;
    if (room.phase === 'live' || !room.players.some((p) => p.id === id)) return null;
    return room.chat;
  }
  function allowed(name, from) {
    return !api.hidden?.(name, from);
  }
  function rows(name, channel) {
    return channel?.log?.list((from) => allowed(name, from)) ?? [];
  }
  api.channel = current;
  api.visible = (id) => rows(profile(id)?.name, current(id));
  api.clean = (packet) => {
    const text = packet?.type === 'text' ? tidy(packet.text) : null;
    return text ? { type: 'text', text } : null;
  };
  api.submit = (packet, seat) => {
    if (!seat || packet.scope !== seat.scope) return { status: 'closed' };
    if (seat.muted) return { status: 'muted' };
    const body = api.clean(packet.body);
    if (!body) return { status: 'invalid' };
    const wait = seat.cost();
    if (wait) return { status: 'wait', wait };
    return { status: 'saved', id: seat.append(seat.name, body) };
  };
  return {
    pair(room) {
      room.chat = channel('Room ' + room.number);
    },
    packet(client, packet) {
      if (packet.kind !== 'chat') return false;
      const { id } = client;
      const place = current(id);
      const name = profile(id)?.name;
      const result = api.submit(
        packet,
        place && {
          name,
          scope: place.scope,
          muted: !!api.silenced?.(name),
          cost: () => api.spend?.(name) ?? 0,
          append: (who, body) => place.log.append(who, body),
        },
      );
      const key = typeof packet.key === 'string' && packet.key.length <= 48 ? packet.key : null;
      api.send(client, { kind: 'posted', key, ...result });
      api.publish();
      return true;
    },
    view(client, room, state) {
      const place = current(client.id);
      if (!place) return;
      const name = profile(client.id).name;
      state.chat = { place: place.place, scope: place.scope, messages: rows(name, place) };
    },
  };
}
