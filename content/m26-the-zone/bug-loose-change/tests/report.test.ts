import { activate, emptyZone, timeLeft } from '../src/charge.js';
import { expect } from 'expect';

test(
  'Report · The Zone steals two lines',
  () => {
    const readings = [];
    for (const charge of [11, 12, 14]) {
      const now = 2500;
      const zone = activate(emptyZone(charge), now);
      readings.push([zone.charge, timeLeft(zone, now)]);
    }
    expect(readings).toEqual([
      [5, 5000],
      [0, 10000],
      [2, 10000],
    ]);
  },
  { hint: 'Compare the charge received to the charge actually spent.' },
);
