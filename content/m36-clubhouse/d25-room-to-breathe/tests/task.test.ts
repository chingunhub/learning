import { expect } from 'expect';
import * as subject from '../src/bucket.js';
const { spend } = subject;

test(
  'Four immediate posts fit and a fifth waits',
  () => {
    let bucket;
    for (let i = 1; i <= 4; i++) {
      const next = spend(bucket, 100);
      expect(next).toEqual({ bucket: { at: 100, credit: 6000 - i * 1500 }, wait: 0 });
      bucket = next.bucket;
    }
    expect(spend(bucket, 100)).toEqual({ bucket, wait: 1500 });
  },
  {
    hint: 'Start full only for an absent bucket. A timestamp or balance of zero is a valid value.',
  },
);

test(
  'A refusal costs nothing and one more millisecond matters',
  () => {
    const a = spend({ credit: 0, at: 0 }, 1499);
    expect(a).toEqual({ bucket: { at: 1499, credit: 1499 }, wait: 1 });
    expect(spend(a.bucket, 1499)).toEqual(a);
    expect(spend(a.bucket, 1500)).toEqual({ bucket: { at: 1500, credit: 0 }, wait: 0 });
  },
  { hint: 'Refill from the latest measurement. A refusal preserves all available credit.' },
);

test(
  'A long silence refills only to capacity',
  () => {
    const before = { credit: 250, at: 20 };
    const a = spend(before, 21000);
    expect(a).toEqual({ bucket: { at: 21000, credit: 4500 }, wait: 0 });
    expect(before).toEqual({ credit: 250, at: 20 });
    expect(a.bucket).not.toBe(before);
  },
  { hint: 'Limit the balance before subtracting the price. Keep the previous input unchanged.' },
);

test(
  'A backwards reading creates no future refill',
  () => {
    const a = spend({ at: 1100, credit: 120 }, 900);
    expect(a).toEqual({ bucket: { at: 1100, credit: 120 }, wait: 1380 });
    expect(spend(a.bucket, 1100)).toEqual(a);
    expect(spend({ at: 1100, credit: 1500 }, 900)).toEqual({
      bucket: { at: 1100, credit: 0 },
      wait: 0,
    });
  },
  { hint: 'Keep the latest timestamp as well as a nonnegative interval.' },
);
