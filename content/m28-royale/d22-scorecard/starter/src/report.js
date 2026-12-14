import { rates } from './splits.js';

export function ledger() {
  // TODO: Give every seat a fresh set of counters.
  return {};
}

export function log(book, hit, burst) {
  // TODO: Some receipts contain a lock, a release, both or neither.
}

export function report(seat, book, ms) {
  // TODO: Copy the counts and derive rates from this seat's own clock.
}
