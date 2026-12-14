import { expect } from 'expect';
import * as subject from '../src/light.js';
function check(d, nx, ny) {
  const out = subject.shade(d, nx, ny);
  expect(out).toHaveLength(3);
  const amount = (x, w) => Math.exp(-Math.pow((d - x) * w, 2));
  const white =
    1.35 * Math.pow(Math.max(0, -0.6 * nx - 0.8 * ny), 8) * amount(0.1, 31) +
    0.42 * amount(0.012, 95);
  for (let c = 0; c < 3; c++) {
    const angle = 44 * d + 4 * nx - 3 * ny + (c * 2 * Math.PI) / 3;
    expect(out[c]).toBeCloseTo(white + 0.31 * amount(0.045, 21) * (1 + Math.sin(angle)), 6);
  }
}

test(
  'The white glint favours the light and can exceed one',
  () => {
    check(0.1, -0.6, -0.8);
    check(0.1, 0.6, 0.8);
    expect(Math.min(...subject.shade(0.1, -0.6, -0.8))).toBeGreaterThan(1);
  },
  { hint: 'Clip negative dot products before raising the facing term to an even power.' },
);

test(
  'The fine edge and broad rim have different centres',
  () => {
    check(0.012, 0, 0);
    check(0.045, 0, 1);
    check(-0.002, -1, 0);
  },
  { hint: 'Subtract the centre first, then multiply by the width factor inside bell.' },
);

test(
  'Red, green and blue have separate phases',
  () => {
    check(0.051, -1, 0);
    check(0.09, 0, -1);
    check(0.058, 0.8, -0.6);
  },
  { hint: 'One full turn is 2π. Shift each channel by one third of that.' },
);

test(
  'Flat interiors retain almost only their pigment',
  () => {
    check(0.5, 0, 0);
    expect(Math.max(...subject.shade(0.4, 0, 0))).toBeLessThan(0.001);
  },
  { hint: 'Return extra light. The brush already knows the base colour.' },
);
