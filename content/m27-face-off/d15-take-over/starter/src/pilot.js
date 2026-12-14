import { command, letGo } from './field.js';
import { press } from './zone.js';
import { schedule, tempo } from './rhythm.js';

export function forget(seat) {
  // TODO: invalidate everything that still depends on this plan.
}

export function control(seat, human) {
  // TODO: keep the pose, release old inputs.
}

export function arm(seat, pick, ms, roll) {
  // TODO: one scheduled route at a time.
  return false;
}

export function drive(seat, ms) {
  // TODO: no action, an early release, or one actual landing note.
}
