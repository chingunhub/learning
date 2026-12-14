// One entry for every checkpoint crossed. A large clear can cross several.
export function record(tape, before, after, ms, stride = 10) {
  const next = tape.slice();
  if (stride <= 0) return next;
  const first = Math.floor(before / stride) * stride + stride;
  for (let lines = first; lines <= after; lines += stride) {
    next.push({ lines, ms });
  }
  return next;
}

export function difference(tape, ghost) {
  for (let i = tape.length - 1; i >= 0; i--) {
    const sample = tape[i];
    const other = ghost.find((split) => split.lines === sample.lines);
    if (other) return sample.ms - other.ms;
  }
  return null;
}

export function rates(placed, lines, ms) {
  if (ms <= 0) return { pps: 0, lpm: 0 };
  return { pps: (placed * 1000) / ms, lpm: (lines * 60000) / ms };
}
