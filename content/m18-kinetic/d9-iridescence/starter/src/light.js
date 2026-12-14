function bell(x) {
  return Math.exp(-x * x);
}

export function shade(d, nx, ny) {
  // TODO The directional glint, the white edge and a different wave for each channel.
  return [0, 0, 0];
}
