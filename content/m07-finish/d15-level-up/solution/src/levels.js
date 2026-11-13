import { DROP_INTERVAL, LINES_PER_LEVEL, MIN_DROP_INTERVAL, SPEED_FACTOR } from './config.js';

// The level a player is on after clearing this many lines. Levels start at 1.
export function levelFor(lines) {
  // Every LINES_PER_LEVEL lines is one more level. Rounding down keeps 0 to 9 on level 1.
  return Math.floor(lines / LINES_PER_LEVEL) + 1;
}

// How many milliseconds one gravity drop costs at this level.
export function dropIntervalFor(level) {
  // Multiply by the factor once for each level above the first.
  const interval = DROP_INTERVAL * SPEED_FACTOR ** (level - 1);
  // A whole number of milliseconds, and never below the floor.
  return Math.max(MIN_DROP_INTERVAL, Math.round(interval));
}
