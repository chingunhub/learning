import { record } from './src/record.js';

// Keep six minutes for a local experiment. The seed stays on the server
// until the game is over. Never include live socket IDs or session data.
const limit = 18000;
export function recorder(api) {
  return {
    start(room, seed) {
      room.log = record(room, seed);
    },
    tick(room, tick, keys) {
      if (tick <= limit) room.log?.write(tick, keys);
    },
    lost(room, index) {
      room.log?.lost(index);
    },
    finish(room) {
      room.film = room.log?.read();
      room.log = null;
    },
    view(client, room, state) {
      if (room?.phase === 'result' && room.film) state.replay = room.film.ticks;
    },
    packet(client, data) {
      if (data.kind !== 'replay') return false;
      const room = api.room(client.id);
      if (!room?.film || room.phase !== 'result' || room.number !== data.number) return true;
      if (client.sentFilm === room) return true;
      client.sentFilm = room;
      const { seed, rule, ticks, actions } = room.film;
      api.send(client, {
        kind: 'film',
        seed,
        rule,
        ticks,
        number: room.number,
        total: actions.length,
      });
      for (let i = 0; i < actions.length; i += 200) {
        api.send(client, {
          kind: 'actions',
          number: room.number,
          actions: actions.slice(i, i + 200),
        });
      }
      return true;
    },
  };
}
