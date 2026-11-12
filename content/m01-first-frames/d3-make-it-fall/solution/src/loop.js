import { MAX_FRAME } from './config.js';

// Call onFrame(dt) once per frame, for as long as the page is open.
// dt is the time since the previous frame, in milliseconds.
export function startLoop(onFrame) {
  // null means "no frame has happened yet". It lives out here so it survives between frames.
  let last = null;

  function frame(now) {
    // The first frame has nothing to measure from. A very long frame is capped.
    const dt = last === null ? 0 : Math.min(now - last, MAX_FRAME);
    last = now;
    onFrame(dt);
    requestAnimationFrame(frame);
  }

  requestAnimationFrame(frame);
}
