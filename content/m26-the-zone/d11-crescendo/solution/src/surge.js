// A bonus per quarter, plus a reward for a very deep bank.
export function surge(zone) {
  const lines = zone.bank.length;
  const tier = [4, 8, 12, 16, 20, 24].filter((n) => lines >= n).length;
  const base = Math.floor((lines * (zone.quarters + 2)) / 4);
  const bonus = base + 4 * Math.max(0, lines - 19);
  return { lines, tier, bonus, total: zone.power + bonus };
}

export function flourish(tier) {
  const steps = [0, 7, 12, 16, 19, 24, 26, 31, 36];
  const notes = [];
  for (let i = 0; i < tier + 3; i++) {
    notes.push({
      at: i * (80 - 6 * tier),
      hz: 165 * 2 ** (steps[i] / 12),
      ms: 300 + 45 * tier,
      peak: 0.04 + 0.004 * tier,
      type: i === 0 ? 'triangle' : 'sine',
    });
  }
  return notes;
}
