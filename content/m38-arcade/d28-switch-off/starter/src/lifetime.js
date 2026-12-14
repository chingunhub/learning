export function lifetime(clock) {
  // TODO keep a private cleanup stack and a closed flag per scene.
  function own(finish) {}
  function listen(target, type, fn) {}
  function frame(draw) {}
  function end() {
    return [];
  }
  return { own, listen, frame, end };
}
