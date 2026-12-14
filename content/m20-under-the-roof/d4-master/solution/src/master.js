export function bestOf(list, rate) {
  let best = null;
  for (const offer of list) {
    const value = rate(offer);
    if (!best || value > best.value) best = { ...offer, value };
  }
  return best;
}

export function stackValue(offer) {
  const { heights, holes, height, bumpiness } = offer.stats;
  const danger = Math.max(0, Math.max(...heights) - 12);
  return (
    8 * offer.cleared -
    0.45 * height -
    7 * holes -
    0.4 * bumpiness -
    4 * danger ** 2 +
    (offer.perfect ? 120 : 0)
  );
}

export function masterValue(offer, chain = 0) {
  let value = stackValue(offer);
  if (offer.difficult) value += 10;
  if (offer.cleared && offer.spin !== 'none') {
    value += offer.spin === 'full' ? 11 : 3;
    if (offer.piece.type === 'T') value += 6;
  }
  if (offer.cleared && !offer.difficult) value -= 2 * Math.min(chain, 6);
  return value;
}
