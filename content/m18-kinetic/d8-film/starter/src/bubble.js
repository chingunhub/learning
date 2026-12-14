function neck(x) {
  return 0.495 - 0.094 * Math.sin(Math.PI * x) ** 4;
}

function notch(x, y) {
  return Math.hypot(Math.max(0, 0.73 - x), Math.max(0, 0.73 - y)) - 0.235;
}

export function distance(mask, x, y) {
  // TODO Same question at every sample. Positive values are inside.
  return -1;
}
