import { SHAPES } from '../engine/pieces.js';
import { rotateRight } from '../engine/rotate.js';
import { rowMask } from './memo.js';

export const FULL = 1023;

export function pack(grid) {
  // TODO: Bottom first, trimmed only above the stack.
  return [];
}

export function patterns(type) {
  // TODO: Four orientations, every column, no duplicates.
  return [];
}

export function drop(rows, pose, ceiling = 20) {
  // TODO: Fall, test the ceiling, merge and clear.
  return null;
}
