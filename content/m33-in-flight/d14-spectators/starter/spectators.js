import { gallery } from './src/observe.js';

export function spectators(api) {
  const watching = gallery(api.game);
  if (!watching) return {};
  const discover = api.room;
  api.dispatch = (id, command) => watching.handle(id, command);
  api.room = (id) => discover(id) ?? watching.find(id);
  return {
    packet(client, packet) {
      if (packet.kind !== 'watch') return false;
      if (!api.dispatch(client.id, { kind: 'watch', number: packet.number }))
        api.send(client, { kind: 'notice', message: 'That public match is unavailable.' });
      api.publish();
      return true;
    },
    view(client, room, data) {
      if (!room && data.phase === 'idle') data.list = watching.list();
    },
    close(client) {
      if (watching.find(client.id)) watching.handle(client.id, { kind: 'leave' });
    },
  };
}
