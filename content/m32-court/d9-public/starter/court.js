// Runs inside Node. This build uses only the modules you have reached.
import { operate } from './clockBench.js';
import * as lobby from './src/lobby.js';
import * as round from './src/round.js';
import * as inbox from './src/inbox.js';
import * as snapshot from './src/snapshot.js';

export function serve(host) {
  return operate(host, 9, { lobby, round, inbox, snapshot });
}
