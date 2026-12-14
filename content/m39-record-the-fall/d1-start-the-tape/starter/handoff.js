import { HEIGHT, LIMIT, validPuzzle, validStart } from './src/rules.js';

// Greedy against Forecast in the CPU course, seed 42. Pairs store inputs through the drop.
// The left seat clears three lines in the twelve rounds. The right seat clears four.
export const matchSample = {
  duel: 1,
  seed: 42,
  rounds: [
    ['HLLLLX', 'HLLLLX'],
    ['LAX', 'LAX'],
    ['LLLAX', 'RAX'],
    ['X', 'RRRRX'],
    ['HAX', 'HRRRRAX'],
    ['HLLX', 'LLAX'],
    ['LLDDDDDDDDDDDDDCLX', 'LLLDDDDDDDDDDDDDDDDDCX'],
    ['LLAX', 'RRX'],
    ['RCDDDDDDDDDDDDDDCX', 'RRRAX'],
    ['RRCX', 'HLAX'],
    ['RRRRAX', 'HRAX'],
    ['RRRRCX', 'LLLZX'],
  ],
};

export function openDuel(text, tape) {
  if (typeof text !== 'string' || text.length > 10000) return null;
  let match;
  try {
    match = JSON.parse(text);
  } catch {
    return null;
  }
  if (match?.duel !== 1 || !Array.isArray(match.rounds)) return null;
  const start = { seed: match.seed, puzzle: null, rounds: match.rounds.length };
  if (!validStart(start)) return null;
  // The source duel never measures thinking time. Stretch short moves so both drops
  // land on the same frame, with no gravity between inputs.
  const lanes = [tape.newTape(start), tape.newTape(start)];
  for (const pair of match.rounds) {
    if (
      !Array.isArray(pair) ||
      pair.length !== 2 ||
      !pair.every((path) => typeof path === 'string' && /^[LRDCZAH]{0,239}X$/.test(path))
    )
      return null;
    const span = Math.max(36, ...pair.map((path) => path.length * 2));
    if (lanes[0].frames + span > LIMIT) return null;
    pair.forEach((path, i) => {
      for (let n = 1; n <= span; n++) {
        const count = Math.floor((n * path.length) / span);
        const due = count > Math.floor(((n - 1) * path.length) / span);
        tape.write(lanes[i], due ? path[count - 1] : null);
      }
    });
  }
  return lanes;
}

// Only used with original lanes returned by openDuel. An edited lane is its own tape.
export function packDuel([left, right]) {
  const turns = (lane) =>
    lane.events
      .map((e) => e.key)
      .join('')
      .match(/[^X]*X/g) ?? [];
  const second = turns(right);
  const rounds = turns(left).map((keys, i) => [keys, second[i]]);
  return JSON.stringify({ duel: 1, seed: left.start.seed, rounds });
}

export const profile = typeof __BLOCKFALL_PROFILE__ === 'string' ? __BLOCKFALL_PROFILE__ : 'main';

export function savedDuel() {
  try {
    return localStorage.getItem('blockfall:duel:v1:' + profile);
  } catch {
    return null;
  }
}

// The editor can represent eight rows. Never crop occupied cells or pretend the held piece
// and the active piece occupy the same square. The challenge starts at a fresh spawn.
export function challengeHere(world) {
  const { grid, piece, queue } = world.game;
  if (grid.slice(0, -HEIGHT).some((row) => row.some(Boolean))) return null;
  const rows = grid.slice(-HEIGHT).map((row) => row.map((c) => (c ? '#' : '.')).join(''));
  const upcoming = world.puzzle
    ? world.puzzle.queue.slice(world.locks)
    : [piece.type, ...queue.slice(0, 3)].join('');
  const t = upcoming.indexOf('T');
  const next = world.puzzle ? upcoming : t >= 0 ? upcoming.slice(0, t + 1) : upcoming;
  const goal = world.puzzle?.goal ?? (next.endsWith('T') ? 'spin' : 'perfect');
  const puzzle = { rows, queue: next, goal };
  return validPuzzle(puzzle) ? puzzle : null;
}
