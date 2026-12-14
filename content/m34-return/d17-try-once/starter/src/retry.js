const delays = [250, 500, 1000, 2000];

export function retries(later, cancel, open) {
  let job = null;
  let count = 0;
  let generation = 0;

  function retry() {
    // TODO: Schedule one live job, guarded by its own generation.
  }
  function reset() {
    // TODO: Invalidate old callbacks, cancel and go back to attempt one.
  }
  return { retry, reset };
}
