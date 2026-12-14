export function record(tape, before, after, ms, stride = 10) {
  // TODO: append every crossing. The old reading doesn't count again.
  return tape.slice();
}

export function difference(tape, ghost) {
  // TODO: find the latest shared checkpoint.
  return null;
}

export function rates(placed, lines, ms) {
  // TODO: convert the units and handle the first frame.
  return { pps: 0, lpm: 0 };
}
