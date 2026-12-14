import { queue } from './queue.js';

export function poolSize(cores) {
  if (!Number.isFinite(cores)) return 1;
  return Math.min(4, Math.max(1, Math.floor(cores) - 1));
}

export function createPool(count, spawn, failed) {
  const work = queue();
  const lanes = [];
  let stopped = false;

  function stop() {
    if (stopped) return;
    stopped = true;
    for (const lane of lanes) lane.worker.terminate();
  }

  function abort(error) {
    if (stopped) return;
    stop();
    failed(error);
  }

  function pump() {
    if (stopped) return;
    for (const lane of lanes) {
      if (lane.job) continue;
      const job = work.next();
      if (!job) break;
      lane.job = job;
      try {
        lane.worker.postMessage(job);
      } catch (error) {
        abort(error);
        return;
      }
    }
  }

  try {
    for (let i = 0; i < count; i++) {
      const worker = spawn();
      const lane = { worker, job: null };
      lanes.push(lane);
      worker.onmessage = ({ data }) => {
        if (stopped || !lane.job || data.ticket !== lane.job.ticket) return;
        work.finish(data);
        lane.job = null;
        pump();
      };
      worker.onerror = worker.onmessageerror = abort;
    }
  } catch (error) {
    abort(error);
  }

  function ask(seat) {
    if (stopped) return;
    const pick = work.ask(seat);
    pump();
    return pick;
  }

  return { ask, stop };
}
