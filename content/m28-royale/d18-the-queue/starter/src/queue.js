import { request, current } from './jobs.js';

export function queue() {
  // TODO: One private Map and a monotonic counter.
  function ask(seat) {
    // TODO: Return a completed pick, keep waiting or register once.
  }

  function next() {
    // TODO: The first live job that hasn't been sent.
  }

  function finish(reply) {
    // TODO: Deliver exactly once to the matching slot.
    return false;
  }

  return { ask, next, finish };
}
