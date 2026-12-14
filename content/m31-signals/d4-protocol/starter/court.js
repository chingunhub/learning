import { decode } from './src/protocol.js';
// A protocol workbench. Return only the part the game could accept.
export function serve(host) {
  host.on('connection', (socket) => {
    socket.on('message', (text) =>
      socket.send(JSON.stringify({ kind: 'inspection', clean: decode(text) })),
    );
  });
}
