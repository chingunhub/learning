import { measure } from '../cpu/features.js';

export function lanes(grid) {
  // TODO: distinguish an uninterrupted wall from a tall one.
  return { ready: 0, residue: 0, rough: 0, holes: 0, peak: 0 };
}

export function wallValue(move) {
  // TODO: score a move during construction.
  return 0;
}
