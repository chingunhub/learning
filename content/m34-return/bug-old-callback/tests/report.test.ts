import { retries } from '../src/retry.js';
import { expect } from 'expect';

test(
  'Report · The cancelled retry wins',
  () => {
    const callbacks = [];
    let opens = 0;
    function later(fn) {
      callbacks.push(fn);
      return callbacks.length;
    }
    const policy = retries(
      later,
      () => {},
      () => {
        opens++;
      },
    );
    policy.retry();
    policy.reset();
    policy.retry();
    callbacks[0]();
    const early = opens;
    callbacks[1]();
    expect([early, opens]).toEqual([0, 1]);
  },
  { hint: 'Even a cancelled callback may already have been handed to this test clock.' },
);
