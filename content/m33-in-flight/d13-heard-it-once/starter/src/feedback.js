export function history(limit = 8) {
  let seq = 0;
  const recent = [];
  function push(hits, seats) {
    // TODO: Give each hit an ID, pair it with this tick's burst and trim.
  }
  return { push, read: () => recent.slice() };
}

export function receiver() {
  let round = 0;
  let last = 0;
  return function play(number, events, emit, quiet = false) {
    // TODO: Skip older pictures and repeats. Even a quiet join remembers IDs.
  };
}
