export function link(url, handlers = {}, Socket = WebSocket) {
  const socket = new Socket(url);
  let closing = false;
  socket.addEventListener('open', () => handlers.open?.());
  socket.addEventListener('message', (event) => handlers.text?.(event.data));
  socket.addEventListener('error', () => handlers.error?.());
  socket.addEventListener('close', (event) => {
    closing = true;
    handlers.close?.(event.code, event.reason);
  });

  function send(text) {
    if (closing || socket.readyState !== 1) return false;
    if (typeof text !== 'string' || socket.bufferedAmount > 65536) return false;
    socket.send(text);
    return true;
  }
  function close() {
    if (closing) return;
    closing = true;
    socket.close();
  }
  return { send, close };
}
