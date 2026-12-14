export function inbox(round) {
  return { round, last: 0, ack: 0, queued: [] };
}

export function accept(box, command) {
  if (command.kind !== 'input' || command.round !== box.round) return false;
  if (command.seq !== box.last + 1 || box.queued.length >= 12) return false;
  box.last = command.seq;
  box.queued.push({ seq: command.seq, key: command.key });
  return true;
}

export function supply(box, seat) {
  return seat.commandQueue.length ? undefined : box.queued[0]?.key;
}

export function confirm(box, seat) {
  if (seat.commandQueue.length || !box.queued.length) return;
  box.ack = box.queued.shift().seq;
}
