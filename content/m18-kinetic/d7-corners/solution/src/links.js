import { strength } from './impact.js';

export function corners(grid, row, col) {
  const read = (r, c) => grid[r]?.[c] ?? null;
  return [read(row, col), read(row, col + 1), read(row + 1, col), read(row + 1, col + 1)];
}

export function mask(colors) {
  let total = 0;
  for (let i = 0; i < 4; i++) {
    if (colors[i] !== null) total += 2 ** i;
  }
  return total;
}

export function pulse(age, distance) {
  if (age < 0 || age >= 320) return 0;
  return (strength(distance) / 8) * (1 - age / 320) ** 2;
}
