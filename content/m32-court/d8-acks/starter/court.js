// Runs inside Node. This build uses only the modules you have reached.
import { operate } from './clockBench.js';
import * as lobby from './src/lobby.js';
import * as round from './src/round.js';
import * as inbox from './src/inbox.js';

export function serve(host) {
  return operate(host, 8, { lobby, round, inbox });
}
