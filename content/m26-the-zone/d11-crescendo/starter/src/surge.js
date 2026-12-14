const steps = [0, 7, 12, 16, 19, 24, 26, 31, 36];

export function surge(zone) {
  // TODO: keep the score bonus in points separate from garbage rows.
  return { lines: zone.bank.length, tier: 0, bonus: 0, total: 0 };
}

export function flourish(tier) {
  // TODO: a phrase the existing synthesiser can play.
  return [];
}
