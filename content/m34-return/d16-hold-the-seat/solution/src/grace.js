import { letGo } from '../modes/field.js';

export function silence(room, id) {
  const index = room.players.findIndex((p) => p.id === id);
  if (index < 0 || room.phase !== 'live') return false;
  const seat = room.world.match.seats[index];
  letGo(seat.game);
  seat.commandQueue = [];
  const box = room.boxes[index];
  box.queued = [];
  box.last = box.ack;
  return true;
}

export function forfeit(room, ids) {
  if (room.phase !== 'live' || room.world.match.outcome) return false;
  const remaining = room.players.filter((p) => !ids.includes(p.id));
  if (remaining.length === room.players.length) return false;
  room.world.match.outcome = { winner: remaining[0]?.id ?? null };
  room.phase = 'result';
  return true;
}
