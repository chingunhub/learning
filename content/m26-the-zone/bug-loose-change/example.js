import { activate, emptyZone, timeLeft } from './src/charge.js';

const readings = [];
for (const charge of [11, 12, 14]) {
  const now = 2500;
  const zone = activate(emptyZone(charge), now);
  readings.push([zone.charge, timeLeft(zone, now)]);
}
console.log(readings);
