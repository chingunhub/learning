export function listen(socket, peers) {
  peers.add(socket);
  socket.on('close', () => peers.delete(socket));
  socket.on('message', (text) => {
    let data;
    try {
      data = JSON.parse(text);
    } catch {
      return;
    }
    if (data?.kind === 'ping' && Number.isSafeInteger(data.id) && data.id >= 0) {
      socket.send(JSON.stringify({ kind: 'pong', id: data.id }));
    }
    if (data?.kind === 'tap' && Number.isInteger(data.cell) && data.cell >= 0 && data.cell < 10) {
      const event = JSON.stringify({ kind: 'tap', cell: data.cell });
      for (const peer of peers) if (peer !== socket) peer.send(event);
    }
  });
}
