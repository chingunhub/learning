import { settle } from './settle.js';
import { emptyZone, earn, activate, timeLeft } from './charge.js';
import { freeze, thaw } from './bank.js';
import { surge } from './surge.js';

export function press(seat, ms) {
  // TODO: start the countdown or request one release.
  return false;
}

export function resolveZone(seat, note, ms) {
  // TODO: earn normally, protect the bank, or release once.
  return settle(seat, note, ms);
}
