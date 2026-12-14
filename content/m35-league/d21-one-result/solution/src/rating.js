export function expected(a, b) {
  return 1 / (1 + 10 ** ((b - a) / 400));
}

export function settleRatings(room, roster) {
  const outcome = room.world?.match.outcome;
  if (!room.ranked || room.phase !== 'result' || room.paid || !outcome) return null;
  const [left, right] = room.players;
  const a = roster.get(left.id);
  const b = roster.get(right.id);
  if (!a || !b || a === b) return null;
  const win = outcome.winner;
  if (win !== null && win !== left.id && win !== right.id) return null;

  const score = win === null ? 0.5 : win === left.id ? 1 : 0;
  const raw = 32 * (score - expected(a.rating, b.rating));
  const delta = Math.sign(raw) * Math.round(Math.abs(raw)) || 0;
  room.paid = true;
  a.rating += delta;
  b.rating -= delta;
  a[score === 1 ? 'won' : score === 0 ? 'lost' : 'drawn']++;
  b[score === 0 ? 'won' : score === 1 ? 'lost' : 'drawn']++;
  return { names: [a.name, b.name], score, delta, ratings: [a.rating, b.rating] };
}
