import { pressure } from './energy.js';

export function target(combo, chain) {
  // TODO Pick the stronger signal.
  return 0;
}

export function follow(current, goal, dt) {
  // TODO Approach the goal by a fraction based on elapsed milliseconds.
  return current;
}

export function ribbon(x, time, heat, layer) {
  // TODO Height of one strip of aurora.
  return 0.6;
}
