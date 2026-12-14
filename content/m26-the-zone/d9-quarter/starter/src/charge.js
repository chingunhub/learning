export function emptyZone(charge = 0) {
  return { charge, quarters: 0, until: 0, bank: [], power: 0, bonus: 0 };
}

export function earn(zone, rows) {
  // TODO: collect lines only while the clock is idle.
  return zone;
}

export function activate(zone, ms) {
  // TODO: buy time with the complete quarters.
  return zone;
}

export function timeLeft(zone, ms) {
  // TODO: measure from the match clock.
  return 0;
}
