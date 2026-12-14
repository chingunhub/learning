// Released keys belong in a replay too, even if no browser sent a keyup.
import { silence, forfeit } from './src/grace.js';

export function deadlines(api) {
  api.quiet = (room, id) => {
    if (silence(room, id))
      api.notify(
        'lost',
        room,
        room.players.findIndex((p) => p.id === id),
      );
  };
  api.endMatch = (room, ids, reason) => {
    if (!forfeit(room, ids)) return;
    room.ending = reason;
    api.notify('finish', room);
  };
  return {};
}
