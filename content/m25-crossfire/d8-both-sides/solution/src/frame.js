import { receive, settle } from './settle.js';

// A turn names seats by index. Their id is the public name on a packet.
export function frame(seats, turns, ms, resolve = settle) {
  const locks = [...turns].sort((a, b) => a.from - b.from);
  const results = locks.map(({ from, to, note }) => ({
    from,
    to,
    ...resolve(seats[from], note, ms),
  }));

  for (const result of results) {
    const { from, to, outgoing } = result;
    const sender = seats[from];
    const target = seats[to];
    const sent = target && target !== sender && !target.game.over ? outgoing : 0;
    result.sent = sent;
    if (sent) {
      receive(target, sender.id, sent, ms);
      sender.stats.sent += sent;
    }
  }
  return results;
}

export function verdict(seats) {
  const alive = seats.filter((s) => !s.game.over);
  if (alive.length > 1) return null;
  if (alive.length === 0) return { winner: null };
  return { winner: alive[0].id };
}
