export function lifetime(clock) {
  const stack = [];
  let closed = false;

  function own(finish) {
    if (closed) finish();
    else stack.push(finish);
  }

  function listen(target, type, fn) {
    if (closed) return;
    target.addEventListener(type, fn);
    own(() => target.removeEventListener(type, fn));
  }

  function frame(draw) {
    if (closed) return;
    let ticket;
    function tick(time) {
      if (closed) return;
      ticket = null;
      draw(time);
      if (!closed) ticket = clock.requestAnimationFrame(tick);
    }
    ticket = clock.requestAnimationFrame(tick);
    own(() => {
      if (ticket !== null) clock.cancelAnimationFrame(ticket);
    });
  }

  function end() {
    if (closed) return [];
    closed = true;
    const failures = [];
    while (stack.length) {
      try {
        const finish = stack.pop();
        finish();
      } catch (error) {
        failures.push(error);
      }
    }
    return failures;
  }

  return { own, listen, frame, end };
}
