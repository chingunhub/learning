export function link(url, handlers = {}, Socket = WebSocket) {
  // TODO: Create one socket. Forward its events to the optional handlers.
  function send(text) {
    // TODO: Check the state and queue before you hand off a line.
    return false;
  }
  function close() {
    // TODO: Remember that we've started closing.
  }
  return { send, close };
}
