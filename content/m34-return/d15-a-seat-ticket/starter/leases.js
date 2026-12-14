// A seat ticket lives only on this server and in its owner's window.
// The transport knows socket.id. The game keeps the original player ID.
import { passes } from './src/ticket.js';

export function leases(api) {
  const book = passes();
  if (!book) return {};
  const missing = new Map();
  const span = 8000;
  const clientFor = (id) => [...api.sockets].find((c) => c.id === id);
  const original = api.room;
  const dispatch = api.dispatch;
  api.away = (id) => missing.has(id);
  api.room = (id) => original(id) ?? clientFor(id)?.review;

  function grant(client) {
    if (client) api.send(client, { kind: 'pass', ticket: book.issue(client.id) });
  }
  function drop(id) {
    book.drop(id);
    missing.delete(id);
    api.notify('retire', id);
  }
  function remove(id) {
    const room = api.game.find(id);
    if (room)
      for (const p of room.players) {
        const other = clientFor(p.id);
        // Each player can finish reading a result at their own speed.
        if (p.id !== id && other && room.phase === 'result') other.review = room;
        drop(p.id);
      }
    dispatch(id, { kind: 'leave' });
  }
  api.dispatch = (id, command) => {
    const client = clientFor(id);
    if (client?.review) {
      if (command.kind === 'leave') {
        client.review = null;
        drop(id);
      }
      return false;
    }
    if (command.kind !== 'leave') return dispatch(id, command);
    const room = api.game.find(id);
    if (room?.phase === 'live' && api.endMatch) {
      api.endMatch(room, [id], 'Conceded');
      return true;
    }
    remove(id);
    return true;
  };

  api.disconnect = (client) => {
    const { id } = client;
    const room = api.game.find(id);
    if (!room) {
      dispatch(id, { kind: 'leave' });
      return;
    }
    if (room.phase === 'lobby' || (room.phase === 'live' && api.endMatch)) {
      const until = api.now() + span;
      if (book.hold(id, until)) {
        room.players.find((p) => p.id === id).ready = false;
        missing.set(id, until);
        api.quiet?.(room, id);
        return;
      }
    }
    remove(id);
  };
  function sweep(now) {
    const expired = book.expire(now);
    for (const id of expired) {
      const room = api.game.find(id);
      if (room?.phase === 'live') api.endMatch?.(room, expired, 'Timed out');
      remove(id);
      if (missing.has(id)) drop(id);
    }
  }
  return {
    pair(room) {
      for (const p of room.players) grant(clientFor(p.id));
    },
    beforeTick: sweep,
    packet(client, packet) {
      const fresh = !client.spoke;
      client.spoke = true;
      if (packet.kind !== 'resume') return false;
      const now = api.now();
      sweep(now);
      const id = fresh && book.claim(packet.ticket, now);
      if (id && api.game.find(id) && !clientFor(id)) {
        client.id = id;
        missing.delete(id);
        api.notify('restored', client);
        api.send(client, { kind: 'return', ok: true });
        grant(client);
      } else api.send(client, { kind: 'return', ok: false });
      client.previous = '';
      api.publish();
      return true;
    },
    view(client, room, state) {
      if (!room) return;
      const off = room.players.find((p) => missing.has(p.id));
      if (off && room.phase !== 'result') {
        const seconds = Math.ceil(Math.max(0, missing.get(off.id) - api.now()) / 1000);
        state.away = off.name + ' disconnected · ' + seconds + 's left';
      }
      if (room.ending) state.ending = room.ending;
    },
  };
}
