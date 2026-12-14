import { keys } from './protocol.js';

export function uplink(round, start = 0) {
  let serial = start;
  let ack = start;
  let received = start;
  const queue = [];

  function press(key) {
    if (!keys.includes(key) || queue.length >= 64) return false;
    queue.push({ kind: 'input', round, seq: ++serial, key });
    return true;
  }
  function update(packet) {
    if (
      packet.round !== round ||
      !Number.isSafeInteger(packet.ack) ||
      !Number.isSafeInteger(packet.last)
    )
      return;
    if (
      packet.ack < ack ||
      packet.last < received ||
      packet.last < packet.ack ||
      packet.last > serial
    )
      return;
    ack = packet.ack;
    received = packet.last;
    while (queue.length && queue[0].seq <= ack) queue.shift();
  }
  function flush(now, send) {
    for (const command of queue) {
      if (command.seq > ack + 12) break;
      if (command.seq <= received || (command.at !== undefined && now - command.at < 800)) continue;
      const { kind, round, seq, key } = command;
      if (!send({ kind, round, seq, key })) break;
      command.at = now;
    }
  }
  return { press, update, flush, pending: () => queue.map((c) => c.key) };
}
