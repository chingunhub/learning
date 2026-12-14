export function radius(ms) {
  const waited = Math.max(0, ms);
  if (waited >= 9000) return Infinity;
  return 50 + Math.floor(waited / 1500) * 50;
}

export function pairRanked(line, now, allowed = () => true) {
  for (const a of line) {
    let best = null;
    let distance = Infinity;
    for (const b of line) {
      if (a.id === b.id || !allowed(a.id, b.id)) continue;
      const gap = Math.abs(a.rating - b.rating);
      const range = Math.min(radius(now - a.since), radius(now - b.since));
      if (gap <= range && gap < distance) {
        best = b;
        distance = gap;
      }
    }
    if (best) return [a.id, best.id];
  }
  return null;
}
