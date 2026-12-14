import { retries } from './src/retry.js';

const callbacks = [];
let opens = 0;
function later(fn) {
  callbacks.push(fn);
  return callbacks.length;
}
const policy = retries(later, () => {}, () => { opens++; });
policy.retry();
policy.reset();
policy.retry();
callbacks[0]();
const early = opens;
callbacks[1]();
console.log([early, opens]);
