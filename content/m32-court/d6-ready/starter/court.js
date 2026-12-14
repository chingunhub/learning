// Runs inside Node. This build uses only the modules you have reached.
import { operate } from './seatBench.js';
import * as protocol from './src/protocol.js';
import * as queue from './src/queue.js';
import * as lobby from './src/lobby.js';

export function serve(host) {
  return operate(host, 6, { protocol, queue, lobby });
}
