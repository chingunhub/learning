import { expect } from 'expect';
import * as subject from '../src/rhythm.js';

test(
  'The specialist sets speed, then the variation changes duration',
  () => {
    expect(subject.tempo(2, 'master', 0.5)).toBe(500);
    expect(subject.tempo(2, 'wide', 0.5)).toBeCloseTo(1000 / 2.24, 7);
    expect(subject.tempo(2, 'speed', 0.5)).toBeCloseTo(1000 / 2.36, 7);
    expect(subject.tempo(2, 'counter', 0)).toBeCloseTo(450, 7);
    expect(subject.tempo(2, 'stacker', 1)).toBeCloseTo(550, 7);
  },
  { hint: 'Multiply the requested speed. Then divide 1000 by that value and vary the interval.' },
);

test(
  'Clamp before division',
  () => {
    expect(subject.tempo(0, 'speed', 0.5)).toBe(2000);
    expect(subject.tempo(5, 'wide', 0.5)).toBe(200);
    expect(subject.tempo(20, 'master', 1)).toBeCloseTo(220);
  },
  { hint: 'Set the minimum effective speed to 0.5 and the maximum to 5.' },
);

test(
  'Every input has an absolute scheduled time',
  () => {
    const moves = Object.freeze(['hold', 'left', 'down', 'down', 'cw', 'drop']);
    const series = subject.schedule(moves, 510, 375);
    expect(series.map((step) => step.key)).toEqual(moves);
    const spent = [3, 6, 7, 8, 11, 15];
    series.forEach((step, i) =>
      expect(step.at).toBeCloseTo(510 + 375 * (0.24 + (0.76 * spent[i]) / 15), 7),
    );
  },
  {
    hint: "The denominator is the weight of the whole route. Include the step's own weight in its numerator.",
  },
);

test(
  'A kick and a straight drop can finish on the same deadline',
  () => {
    expect(subject.schedule([], 5, 10)).toEqual([]);
    expect(subject.schedule(['drop'], 20, 480)).toEqual([{ key: 'drop', at: 500 }]);
    const steps = subject.schedule([...Array(17).fill('down'), 'cw', 'drop'], 20, 480);
    expect(steps.at(-1).at).toBeCloseTo(500);
    expect(steps[1].at).toBeGreaterThan(steps[0].at);
  },
  { hint: 'The full weight at the last step should yield the whole duration.' },
);
