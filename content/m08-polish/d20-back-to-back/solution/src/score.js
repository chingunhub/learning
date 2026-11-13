import { COMBO_POINTS, LINE_POINTS } from './config.js';

// The points one landing earns for the rows it cleared.
// `cleared` is how many rows went (0 to 4). `combo` is how many landings in a row
// had already cleared something before this one.
export function clearScore(cleared, combo) {
  // No rows, no points: a combo bonus is only paid on a clear.
  if (cleared === 0) return 0;
  // The number of rows is the index into the table.
  return LINE_POINTS[cleared] + COMBO_POINTS * combo;
}

// Was this a hard clear: four rows at once, or a spin that cleared something?
export function isDifficult(cleared, spin) {
  return cleared === 4 || (spin && cleared > 0);
}
