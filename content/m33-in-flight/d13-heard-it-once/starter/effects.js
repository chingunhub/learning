// The exercise supplies a small history. Include only the new events plus
// one previously seen event on an update. A receipt can be much larger
// than a row of the well, especially when a Zone releases.
import { history } from './src/feedback.js';

export function effects() {
  return {
    start(room) {
      room.fx = history();
    },
    tick(room, tick, keys, hits) {
      room.fx?.push(hits, room.world.match.seats);
    },
    view(client, room, state) {
      if (!room?.fx) return;
      const events = room.fx.read();
      const cursor = client.roundSeen === room.number ? client.eventSeen : 0;
      const last = events.at(-1)?.id ?? 0;
      if (last > cursor || cursor === 0) state.events = events.filter((e) => e.id >= cursor);
      client.roundSeen = room.number;
      client.eventSeen = last;
    },
  };
}
