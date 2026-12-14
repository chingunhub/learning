import { keys } from './protocol.js';

export function uplink(round, start = 0) {
  let serial = start;
  let ack = start;
  let received = start;
  const queue = [];

  function press(key) {
    // TODO: Give valid keys a place in line and a new sequence number.
  }
  function update(packet) {
    // TODO: Validate both counters and retire only the played prefix.
  }
  function flush(now, send) {
    // TODO: Offer keys in order. Respect capacity, receipts and retry time.
  }
  return { press, update, flush, pending: () => queue.map((c) => c.key) };
}
