import { COMBO_POINTS, LINE_POINTS } from './config.js';

export function clearScore(cleared, combo) {
  if (cleared === 0) return 0;
  return LINE_POINTS[cleared] + COMBO_POINTS * combo * cleared;
}
