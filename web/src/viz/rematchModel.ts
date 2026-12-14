// One turn is four destinations plus a few facts the final board can't tell us.
// Cell indexes run left to right from 0 (top left) to 199 (bottom right).
export type Landing = [
  type: string,
  cells: number[],
  hold: boolean,
  spin: 'none' | 'mini' | 'full',
  chain: number,
  combo: number,
];
export const faces = ['master', 'perfect', 'speed', 'adaptive'] as const;
export type Rematches = Record<(typeof faces)[number], [Landing[], Landing[]][]>;
export const metrics = [
  'T triples',
  'T doubles',
  'Perfect clears',
  'Best B2B',
  'Best combo',
  'Fours',
  'Locks',
];

export interface Picture {
  before: string;
  after: string;
  landing: Landing;
  rows: number[];
  perfect: boolean;
  totals: number[];
}

const blank = '.'.repeat(10);

/** Rebuild only the picture. The game has already decided which inputs counted
 * as a spin and what happened to both streaks. No planner runs in the lesson. */
export function replayTurns(moves: Landing[]) {
  let grid = blank.repeat(20);
  const totals = metrics.map(() => 0);
  return moves.map((landing, i): Picture => {
    const before = grid;
    const [type, cells, , spin, b2b, combo] = landing;
    const painted = [...before];
    for (const pos of cells) {
      if (pos < 0) continue;
      if (painted[pos] !== '.') throw new Error('Occupied square on turn ' + (i + 1));
      painted[pos] = type;
    }
    const rows = [];
    grid = '';
    for (let r = 0; r < 20; r++) {
      const line = painted.slice(r * 10, r * 10 + 10).join('');
      if (line.includes('.')) grid += line;
      else rows.push(r);
    }
    grid = blank.repeat(rows.length) + grid;
    const perfect = rows.length > 0 && grid === blank.repeat(20);
    if (type === 'T' && spin === 'full') {
      if (rows.length === 3) totals[0]++;
      if (rows.length === 2) totals[1]++;
    }
    if (perfect) totals[2]++;
    totals[3] = Math.max(totals[3], b2b);
    totals[4] = Math.max(totals[4], combo);
    if (rows.length === 4) totals[5]++;
    totals[6]++;
    return { before, after: grid, landing, rows, perfect, totals: totals.slice() };
  });
}

export function compareTurns(pair: [Landing[], Landing[]], metric: number) {
  const sides = pair.map(replayTurns);
  // Keep the same framing on both sides for a whole seed. Low stacks
  // leave room to enlarge the cells without losing any of the action.
  const top = Math.min(...pair.flat().flatMap((turn) => turn[1]));
  const height = Math.min(20, Math.max(10, 22 - Math.floor(top / 10)));
  const length = Math.max(...sides.map((s) => s.length));
  const changes: number[] = [];
  let split = -1;
  for (let i = 0; i < length; i++) {
    const [a, b] = sides.map((s) => s[i]);
    // Compare the action, even when both disappear in a clear.
    if (
      split < 0 &&
      (!a ||
        !b ||
        a.landing[0] !== b.landing[0] ||
        a.landing[2] !== b.landing[2] ||
        a.landing[3] !== b.landing[3] ||
        a.landing[1].some((p, j) => p !== b.landing[1][j]))
    )
      split = i;
    if (metric < 6 && sides.some((s) => s[i] && s[i].totals[metric] > (s[i - 1]?.totals[metric] ?? 0)))
      changes.push(i);
  }
  if (metric === 6) changes.push(Math.min(...sides.map((s) => s.length)), length - 1);
  const marks = [...new Set(changes.filter((i) => i < length))].sort((a, b) => a - b);
  const different = marks.find(
    (i) =>
      (sides[0][i] ?? sides[0].at(-1)!).totals[metric] !== (sides[1][i] ?? sides[1].at(-1)!).totals[metric],
  );
  return { sides, height, length, split, marks, first: different ?? marks[0] ?? Math.max(0, split) };
}
