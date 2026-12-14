import { weight } from './packing.js';

export function pocket(rows, size) {
  let best = null;
  for (let base = Math.max(0, rows.length - 6); base < rows.length; base++) {
    const low = rows[base],
      mid = rows[base + 1] ?? 0,
      high = rows[base + 2] ?? 0;
    const ledge = rows[base + 3] ?? 0,
      roof = rows[base + 4] ?? 0;
    const missing = 10 * size - 4 - weight(low) - weight(mid) - (size === 3 ? weight(high) : 0);
    if (missing < 0) continue;
    for (let x = 1; x < 9; x++) {
      const shaft = 1 << x;
      if ((low | mid | high) & shaft) continue;
      for (const side of [-1, 1]) {
        const wing = 1 << (x + side),
          span = 7 << (x - 1);
        let ready = false;
        if (size === 3) {
          const outer = x + 2 * side;
          if (
            outer < 0 ||
            outer >= 10 ||
            (mid | roof) & wing ||
            ledge & (shaft | wing | (1 << outer))
          )
            continue;
          ready = Boolean(roof & shaft);
        } else {
          if (mid & span) continue;
          ready = Boolean(high & wing);
        }
        const slots = size === 3 ? shaft | wing : span;
        const buried =
          (~low & (mid | high | ledge | roof) & ~shaft) | (~mid & (high | ledge | roof) & ~slots);
        if (buried) continue;
        if (size === 3 && (ledge | roof) & ~high & ~shaft) continue;
        const lip = !!(low & wing) && (size === 2 || !!(high & wing));
        const quality = -missing + 3 * Number(lip) + 4 * Number(ready);
        if (!best || quality > best.quality) best = { base, x, side, quality, missing, ready };
      }
    }
  }
  return best;
}
