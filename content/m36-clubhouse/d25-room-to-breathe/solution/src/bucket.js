export const price = 1500;
export const capacity = 4 * price;

export function spend(bucket, now) {
  const previous = bucket ?? { at: now, credit: capacity };
  const at = Math.max(now, previous.at);
  const full = Math.min(capacity, previous.credit + at - previous.at);
  const wait = Math.max(0, price - full);
  const credit = wait > 0 ? full : full - price;
  return { bucket: { at, credit }, wait };
}
