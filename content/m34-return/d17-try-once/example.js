import { retries } from './src/retry.js';

// Keep the clock manual. What happens to a cancelled callback?
const tasks = [];
function later(fn, ms) {
  tasks.push(fn);
  return tasks.length;
}
const policy = retries(later, () => {}, () => console.log('Open'));
if (policy) {
  console.log(policy.retry(), policy.retry());
  tasks[0]?.();
  console.log(policy.retry());
  policy.reset();
  tasks[1]?.();
}
