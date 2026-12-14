function bell(x) {
  return Math.exp(-x * x);
}

export function shade(d, nx, ny) {
  const facing = Math.max(0, -0.6 * nx - 0.8 * ny);
  const reflection = 1.35 * facing ** 8 * bell((d - 0.1) * 31);
  const edge = 0.42 * bell((d - 0.012) * 95);
  const rim = 0.62 * bell((d - 0.045) * 21);
  const phase = d * 44 + nx * 4 - ny * 3;
  return [0, 1, 2].map((i) => {
    const wave = 0.5 + 0.5 * Math.sin(phase + (i * 2 * Math.PI) / 3);
    return reflection + edge + rim * wave;
  });
}
