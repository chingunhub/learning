const delays = [250, 500, 1000, 2000];

export function retries(later, cancel, open) {
  let job = null;
  let count = 0;
  let generation = 0;

  function retry() {
    if (job !== null) return false;
    const delay = delays[Math.min(count, delays.length - 1)];
    const tag = ++generation;
    count++;
    job = later(() => {
      if (tag !== generation || job === null) return;
      job = null;
      open();
    }, delay);
    return delay;
  }
  function reset() {
    generation++;
    if (job !== null) cancel(job);
    job = null;
    count = 0;
  }
  return { retry, reset };
}
