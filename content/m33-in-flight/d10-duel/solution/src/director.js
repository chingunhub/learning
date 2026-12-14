import { enter, withdraw } from './queue.js';
import { table, configure, ready } from './lobby.js';
import { round, advance } from './round.js';
import { inbox, accept, supply, confirm } from './inbox.js';

export function director(seed = 1, events = {}) {
  let line = [];
  let serial = 0;
  const rooms = new Set();
  const find = (id) => [...rooms].find((r) => r.players.some((p) => p.id === id));

  function handle(id, command) {
    const room = find(id);
    if (command.kind === 'leave') {
      line = withdraw(line, id);
      if (room) rooms.delete(room);
      return;
    }
    if (!room && command.kind === 'join') {
      const arrival = { id, name: command.name, code: command.code };
      const result = enter(line, arrival, events.compatible);
      line = result.line;
      if (result.pair) {
        const next = table(result.pair, ++serial);
        next.code = command.code;
        rooms.add(next);
        events.pair?.(next);
      }
      return;
    }
    if (!room) return;
    if (command.kind === 'rule') configure(room, id, command.value);
    if (command.kind === 'ready' && ready(room, id, command.value)) {
      room.world = round(room, seed + room.number);
      room.boxes = room.players.map(() => inbox(room.number));
      events.start?.(room);
    }
    if (command.kind === 'input' && room.phase === 'live') {
      const index = room.players.findIndex((p) => p.id === id);
      return accept(room.boxes[index], command);
    }
  }

  function clock(elapsed) {
    for (const room of rooms) {
      if (room.phase !== 'live') continue;
      const seats = room.world.match.seats;
      let keys;
      advance(
        room.world,
        elapsed,
        () => {
          keys = room.boxes.map((box, i) => supply(box, seats[i]));
          return keys;
        },
        (tick, hits) => {
          room.boxes.forEach((box, i) => confirm(box, seats[i]));
          events.tick?.(room, tick, keys, hits);
        },
      );
      if (room.world.match.outcome) {
        room.phase = 'result';
        events.finish?.(room);
      }
    }
  }

  return { handle, clock, find, rooms, waiting: () => line.slice() };
}
