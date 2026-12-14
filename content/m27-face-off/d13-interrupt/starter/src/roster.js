// The old seat plus the extra state of a live rival.
// Each game gets the same piece stream, but has its own pace generator.
import { createRandom } from '../engine/random.js';
import { player } from './settle.js';
import { emptyZone } from './charge.js';

export function roster(teams, seed, useZone = true) {
  const seats = teams.map(({ id, face, human = false, pps = 2 }, index) => ({
    ...player(id, seed),
    face,
    human,
    pps,
    useZone,
    zone: emptyZone(),
    release: false,
    commandQueue: [],
    tempoRandom: createRandom(seed + 131 * index + 1),
    placed: 0,
    program: null,
    version: 0,
    tactic: null,
    last: null,
    lastBurst: null,
  }));
  return { seats, ms: 0, paused: false, outcome: null };
}
