import { pressure } from './energy.js';

export function target(combo, chain) {
  return Math.max(pressure(combo), pressure(chain));
}

export function follow(current, goal, dt) {
  if (dt <= 0) return current;
  const halfLife = goal > current ? 400 : 900;
  const gap = goal - current;
  return goal - gap * 0.5 ** (dt / halfLife);
}

export function ribbon(x, time, heat, layer) {
  const wave = 0.12 * Math.sin(7 * x + time + layer);
  const ripple = 0.045 * Math.sin(21 * x - 1.6 * time);
  return 0.6 + layer * 0.08 + wave + ripple - 0.16 * heat;
}
