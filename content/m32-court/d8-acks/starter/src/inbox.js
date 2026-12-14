export function inbox(round) {
  return { round, last: 0, ack: 0, queued: [] };
}

export function accept(box, command) {
  // TODO: Admit one expected command for the right round, with a capacity limit.
  return false;
}

export function supply(box, seat) {
  // TODO: Peek unless the engine already has this command.
}

export function confirm(box, seat) {
  // TODO: Advance the acknowledgement only when the engine is done.
}
