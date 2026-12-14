export function listen(socket, peers) {
  // TODO: Remember this connection until it closes.
  socket.on('message', (text) => {
    // TODO: Read the JSON without letting a broken message take down the room.
    // TODO: Reply to a ping. Forward a tap only to the other players.
  });
}
