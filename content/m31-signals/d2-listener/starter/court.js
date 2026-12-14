// Runs in Node. Each connection gets its own two-way stream.
import { listen } from './src/echo.js';
export function serve(host) {
  const peers = new Set();
  host.on('connection', (socket) => listen(socket, peers));
}
