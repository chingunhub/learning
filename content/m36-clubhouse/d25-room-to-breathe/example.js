import { spend } from './src/bucket.js';

// Try a burst and a short pause, then wait longer.
let bucket = null;
for (const now of [0, 0, 0, 0, 200, 1500]) {
  const result = spend(bucket, now);
  if (result) {
    bucket = result.bucket;
    console.log(now, result.wait);
  }
}
