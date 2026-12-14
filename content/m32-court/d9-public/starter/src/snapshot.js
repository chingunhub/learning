import { COLORS } from '../engine/config.js';
import { GARBAGE } from '../rivals/counter.js';
import { createPiece } from '../engine/pieces.js';
import { rotateRight } from '../engine/rotate.js';

const colors = { ...COLORS, '#': GARBAGE, '.': null };
const letters = new Map(Object.entries(colors).map(([key, value]) => [value, key]));

export function pack(grid) {
  // TODO: Ten small letters for a row, including air and garbage.
  return [];
}
export function unpack(lines) {
  // TODO: Rebuild the rows as arrays of colours.
  return [];
}
export function pose(data) {
  // TODO: Restore a fresh piece using only its public pose.
  return null;
}
export function picture(seat) {
  // TODO: Return independent public fields for one seat.
  return null;
}
