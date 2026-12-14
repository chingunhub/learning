import { expect } from 'expect';
import * as subject from '../src/energy.js';

test(
  'Pressure has a midpoint and a ceiling',
  () => {
    expect([-10, 0, 2, 8, 24].map(subject.pressure)).toEqual([0, 0, 0.2, 0.5, 0.75]);
    expect(subject.pressure(5000)).toBeLessThan(1);
    expect(subject.pressure(5000)).toBeGreaterThan(0.99);
  },
  { hint: 'Clamp to zero first. Divide by n + 8.' },
);

test(
  'Growth is linear in pressure while motion is quadratic',
  () => {
    for (const t of [17, 203, 481.5, 1209]) {
      const b = subject.counter(8, t);
      expect(b.power).toBe(0.5);
      expect(b.scale).toBeCloseTo(1.05);
      expect(b.dx).toBeCloseTo(0.75 * (0.7 * Math.sin(t / 47) + 0.3 * Math.sin(t / 13)), 7);
      expect(b.lean).toBeCloseTo(0.075 * 0.25 * Math.sin(t / 73), 7);
    }
  },
  { hint: 'Square the pressure for displacement and lean only. The clock is in milliseconds.' },
);

test(
  'Repainting a frame is repeatable, even at very high counts',
  () => {
    const a = subject.counter(200, 530);
    subject.counter(15, 210);
    const b = subject.counter(200, 530);
    expect(a).toEqual(b);
    expect(a).not.toBe(b);
    expect(Math.abs(b.dx)).toBeLessThanOrEqual(3);
    expect(Math.abs(b.lean)).toBeLessThanOrEqual(0.075);
  },
  { hint: 'Avoid random values or a shared pose object.' },
);

test(
  'Still mode keeps growth without movement',
  () => {
    const b = subject.counter(24, 401, true);
    expect(b.scale).toBeCloseTo(1.075);
    expect(b.power).toBe(0.75);
    expect(b.dx === 0 && b.lean === 0).toBe(true);
  },
  { hint: 'Keep the static outline, even while the badge is stationary.' },
);
