// Runs inside Node. This build uses only the modules you have reached.
import { operate } from './clockBench.js';
import * as lobby from './src/lobby.js';
import * as round from './src/round.js';

export function serve(host) {
  return operate(host, 7, { lobby, round });
}
