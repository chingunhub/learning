export function emptyZone(charge = 0) {
  return { charge, quarters: 0, until: 0, bank: [], power: 0, bonus: 0 };
}

export function earn(zone, rows) {
  if (zone.quarters) return zone;
  return { ...zone, charge: Math.min(24, zone.charge + rows) };
}

export function activate(zone, ms) {
  const quarters = Math.floor(zone.charge / 6);
  if (zone.quarters || !quarters) return zone;
  return {
    ...zone,
    charge: zone.charge - 6 * quarters,
    quarters,
    until: ms + 5000 * quarters,
  };
}

export function timeLeft(zone, ms) {
  return zone.quarters ? Math.max(0, zone.until - ms) : 0;
}
