// Runs in Node. Each connection gets its own two-way stream.
// The first lab repeats everything back to the sender.
export function serve(host) {
  host.on('connection', (socket) => {
    socket.on('message', (text) => socket.send(text));
  });
}
