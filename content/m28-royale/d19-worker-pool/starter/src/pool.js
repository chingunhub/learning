import { queue } from './queue.js';

export function poolSize(cores) {
  // TODO: Suggest one to four lanes.
  return 1;
}

export function createPool(count, spawn, failed) {
  const work = queue();
  const lanes = [];
  let stopped = false;
  function stop() {
    // TODO: Release every worker once.
  }
  function abort(error) {
    // TODO: Stop the group and explain why.
  }
  function pump() {
    // TODO: Assign waiting jobs to idle lanes.
  }
  // TODO: Spawn the workers and install message and error handlers.
  function ask(seat) {
    // TODO: Poll, pump and return the result.
  }
  return { ask, stop };
}
