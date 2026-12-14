import { spend } from './src/bucket.js';

export function refill(api) {
  // The profile owns the budget. Opening another socket never refills it.
  const buckets = new Map();
  api.spend = (name) => {
    const result = spend(buckets.get(name), api.now());
    if (!result) return 0;
    buckets.set(name, result.bucket);
    return result.wait;
  };
  return {};
}
