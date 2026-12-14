// Target pieces per second. Relative speed follows the active specialist.
export function tempo(base, style, roll) {
  const factor = style === 'speed' ? 1.18 : style === 'wide' ? 1.12 : 1;
  const pps = Math.max(0.5, Math.min(5, base * factor));
  return (1000 / pps) * (0.9 + 0.2 * roll);
}

export function schedule(moves, ms, duration) {
  const weights = moves.map((key) => (key === 'down' ? 1 : key === 'drop' ? 4 : 3));
  const total = weights.reduce((sum, n) => sum + n, 0);
  let spent = 0;
  return moves.map((key, i) => {
    spent += weights[i];
    const part = 0.24 + (0.76 * spent) / total;
    return { key, at: ms + duration * part };
  });
}
