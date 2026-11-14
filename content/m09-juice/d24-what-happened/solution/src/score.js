import { CLEAR_NAMES, COMBO_POINTS, LINE_POINTS, MINI_SPIN_POINTS, SPIN_POINTS } from './config.js';

// The points one landing earns for the rows it cleared.
// `cleared` is how many rows went (0 to 4). `combo` is how many landings in a row
// had already cleared something before this one.
export function clearScore(cleared, combo) {
  // No rows, no points: a combo bonus is only paid on a clear.
  if (cleared === 0) return 0;
  // The number of rows is the index into the table.
  return LINE_POINTS[cleared] + COMBO_POINTS * combo;
}

// Was this a hard clear: four rows at once, or a spin of either kind that cleared something?
// `spin` is 'none', 'mini' or 'full'.
export function isDifficult(cleared, spin) {
  return cleared === 4 || (spin !== 'none' && cleared > 0);
}

// The bonus for a spin of this kind that cleared this many rows.
export function spinPoints(spin, cleared) {
  if (spin === 'full') return SPIN_POINTS[cleared];
  if (spin === 'mini') return MINI_SPIN_POINTS[cleared];
  return 0;
}

// The lines to call out for one landing, most important first. An empty list if it was nothing special.
export function describeLanding(landing) {
  const lines = [];
  const rows = CLEAR_NAMES[landing.rows];
  if (landing.spin !== 'none') {
    // "MINI T-SPIN DOUBLE", "T-SPIN", "S-SPIN SINGLE": leave out the parts that are empty.
    const words = [landing.spin === 'mini' ? 'MINI' : '', `${landing.type}-SPIN`, rows];
    lines.push(words.filter((word) => word !== '').join(' '));
  } else if (landing.rows > 0) {
    lines.push(rows);
  }
  if (landing.chain >= 2) lines.push(`BACK-TO-BACK x${landing.chain}`);
  if (landing.combo >= 2) lines.push(`${landing.combo} COMBO`);
  if (landing.perfect) lines.push('PERFECT CLEAR');
  return lines;
}
