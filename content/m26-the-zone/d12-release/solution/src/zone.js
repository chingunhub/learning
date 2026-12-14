import { settle } from './settle.js';
import { emptyZone, earn, activate, timeLeft } from './charge.js';
import { freeze, thaw } from './bank.js';
import { surge } from './surge.js';

export function press(seat, ms) {
  if (seat.game.over) return false;
  if (seat.zone.quarters) {
    seat.release = true;
    return true;
  }
  seat.zone = activate(seat.zone, ms);
  return seat.zone.quarters > 0;
}

export function resolveZone(seat, note, ms) {
  if (!seat.zone.quarters) {
    seat.zone = earn(seat.zone, note?.rows ?? 0);
    return settle(seat, note, ms);
  }

  seat.zone = freeze(seat.zone, seat.game, note);
  const blocked = seat.game.over;
  const expired = timeLeft(seat.zone, ms) === 0;
  if (!blocked && !expired && !seat.release) return settle(seat, note, ms, 0, true);

  const summary = surge(seat.zone);
  seat.lastBurst = { ...summary, at: ms, bank: seat.zone.bank };
  thaw(seat.game, Boolean(note) || blocked);
  seat.zone = emptyZone(seat.zone.charge);
  seat.release = false;
  return settle(seat, note, ms, summary.total, true);
}
