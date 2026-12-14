export function point(col, row, width, height) {
  const x = col + 0.5 - width / 2;
  const y = height / 2 - (row + 0.5);
  return [x / height, y / height];
}

export function ink(distance, feather) {
  const t = Math.min(1, Math.max(0, 0.5 - distance / (2 * feather)));
  return t * t * (3 - 2 * t);
}
