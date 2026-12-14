// Only public profile information is persisted here. Each build has one
// running league. Blockfall saves the book in this drill and learning run.
import { registry } from './src/proof.js';

export function league(api) {
  const previous = api.host.read();
  const data = previous ?? { scope: crypto.randomUUID(), players: [], results: [] };
  const players = new Map(data.players.map((p) => [p.name.toLowerCase(), p]));
  const roster = new Map();
  const ranked = new Set();
  const auth = registry(players);
  const session = (id) => [...api.sockets].find((c) => c.id === id);
  const profile = (id) => roster.get(id);
  const busy = (id) =>
    !!api.room(id) || api.game.waiting().some((p) => p.id === id) || !!api.enrolled?.(id);
  const publicRow = (p) => ({
    name: p.name,
    rating: p.rating,
    won: p.won,
    lost: p.lost,
    drawn: p.drawn,
  });
  const playerId = (name) => [...roster].find(([, p]) => p.name === name)?.[0];
  const save = () => {
    data.players = [...players.values()];
    api.host.save(data);
  };
  const notice = (client, message) => api.send(client, { kind: 'league', message });
  const known = (id) => [...roster].some(([other, p]) => p === id);
  api.league = {
    data,
    players,
    roster,
    ranked,
    session,
    profile,
    busy,
    publicRow,
    playerId,
    save,
    notice,
  };
  if (!previous) save();

  function status(id) {
    if (!id) return 'Away';
    if (api.away(id)) return 'Returning';
    if (api.game.find(id)) return 'In a room';
    if (busy(id)) return 'Busy';
    return 'Available';
  }
  function leave(id) {
    auth?.drop(id);
    ranked.delete(id);
    roster.delete(id);
  }
  async function login(client, signature) {
    const { id } = client;
    const oldSize = players.size;
    const entry = await auth?.finish(id, signature);
    if (players.size !== oldSize) save();
    if (!api.sockets.has(client) || client.id !== id) return;
    client.checking = false;
    if (!entry) {
      notice(client, 'Could not verify. Check your proof, the name and the time limit.');
      return;
    }
    if (profile(id) || known(entry) || busy(id)) {
      notice(client, 'That player or seat is already in use.');
      return;
    }
    roster.set(id, entry);
    api.notify('signed', client, entry);
    notice(client, 'Signed in as ' + entry.name + '.');
    api.publish();
  }

  return {
    open(client) {
      api.send(client, { kind: 'league-info', scope: data.scope });
    },
    close(client) {
      if (!api.away(client.id)) leave(client.id);
    },
    retire(id) {
      if (!session(id)) leave(id);
    },
    compatible(a, b) {
      return ranked.has(a.id) === ranked.has(b.id);
    },
    packet(client, p) {
      const id = client.id;
      if (p.kind === 'join' && !busy(id)) {
        ranked.delete(id);
        if (api.ratings && p.ranked === true) {
          if (!profile(id) || p.code !== '') {
            notice(client, 'Ranked requires a local profile and a blank room code.');
            return true;
          }
          ranked.add(id);
        }
      }
      if (!['identify', 'prove', 'signout'].includes(p.kind)) return false;
      if (busy(id) || client.checking) {
        notice(client, 'Finish the current action first.');
        return true;
      }
      if (p.kind === 'signout') {
        api.notify('signout', id);
        leave(id);
        notice(client, 'Signed out on this window.');
        api.publish();
        return true;
      }
      if (profile(id)) {
        notice(client, 'Sign out before changing player.');
        return true;
      }
      if (p.kind === 'identify') {
        const nonce = auth?.ask(id, p.name, p.publicKey);
        if (nonce) api.send(client, { kind: 'nonce', name: p.name, nonce });
        else notice(client, 'That name is unavailable. Choose another practice handle.');
      } else {
        client.checking = true;
        login(client, p.signature).catch(() => {
          client.checking = false;
          notice(client, 'Could not check that signature. Try again.');
        });
      }
      return true;
    },
    before(client, command) {
      const id = client.id;
      if (command.kind === 'join') {
        if (client.checking) {
          notice(client, 'Wait for sign-in.');
          return false;
        }
        const p = profile(id);
        if (p) command.name = p.name;
      }
      if (command.kind === 'rule' && api.game.find(id)?.ranked) return false;
      if (command.kind === 'leave') ranked.delete(id);
    },
    pair(room) {
      room.ranked =
        !!api.ratings && !room.code && room.players.every((p) => ranked.has(p.id) && profile(p.id));
      room.profiles = room.players.map((p) => !!profile(p.id));
    },
    view(client, room, state) {
      const me = profile(client.id);
      state.me = me ? publicRow(me) : null;
      if (room) {
        state.ranked = room.ranked;
        state.players.forEach((p, i) => {
          p.signed = room.profiles?.[i] ?? false;
        });
      }
      if (state.phase === 'idle') {
        state.league = [...players.values()]
          .map((p) => ({
            ...publicRow(p),
            status: status(playerId(p.name)),
          }))
          .sort((p, q) => q.rating - p.rating || p.name.localeCompare(q.name));
      }
    },
  };
}
