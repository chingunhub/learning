// A full forecast and only public battle signals. This snapshot is also
// the object we'll send to a worker in the next chapter.
import { readTurn } from '../cpu/turn.js';
import { waiting } from './packets.js';

export function snapshot(seat) {
  const g = seat.game;
  const first = g.grid.findIndex((line) => line.some((c) => c !== null));
  return {
    ...readTurn(g),
    next: g.queue.slice(0, 6),
    placed: seat.placed,
    chain: g.backToBack,
    combo: g.combo,
    tactic: seat.tactic ? { ...seat.tactic } : null,
    room: first === -1 ? g.grid.length : first,
    active: seat.zone.quarters > 0,
    bank: seat.zone.bank.length,
    charge: seat.useZone ? seat.zone.charge : 0,
    incoming: waiting(seat.pending),
  };
}
