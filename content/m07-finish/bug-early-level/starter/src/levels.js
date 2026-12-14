import { DROP_INTERVAL, LINES_PER_LEVEL, MIN_DROP_INTERVAL, SPEED_FACTOR } from './config.js';

export function levelFor(lines) {
  return Math.round(lines / LINES_PER_LEVEL) + 1;
}

export function dropIntervalFor(level) {
  const interval = DROP_INTERVAL * SPEED_FACTOR ** (level - 1);
  return Math.max(MIN_DROP_INTERVAL, Math.round(interval));
}
