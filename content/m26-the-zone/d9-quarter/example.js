import { emptyZone, earn, activate, timeLeft } from './src/charge.js';

// Cross the second threshold with one line to spare.
const cold = emptyZone(11);
if (cold) {
  const warm = earn(cold, 2);
  if (warm) {
    const zone = activate(warm, 1000);
    if (zone) console.log(zone.charge, timeLeft(zone, 1400));
  }
}
