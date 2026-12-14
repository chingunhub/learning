export function history(limit = 8) {
  let seq = 0;
  const recent = [];
  function push(hits, seats) {
    for (const hit of hits) {
      const seat = seats[hit.from];
      const burst = seat.lastBurst?.at === hit.at ? seat.lastBurst : null;
      recent.push({ id: ++seq, hit, burst });
      if (recent.length > limit) recent.shift();
    }
  }
  return { push, read: () => recent.slice() };
}

export function receiver() {
  let round = 0;
  let last = 0;
  return function play(number, events, emit, quiet = false) {
    if (number < round) return;
    if (number > round) {
      round = number;
      last = 0;
    }
    for (const event of events) {
      if (event.id <= last) continue;
      last = event.id;
      if (!quiet) emit(event);
    }
  };
}
