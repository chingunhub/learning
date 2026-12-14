/** Six legal L landings in the CPU lesson's seed-32 puzzle. Only the bottom
 * four rows are occupied. The course test compares every cell and score with
 * the game after placing each of the 17 straight I replies. */
const placements = [
  ['Right edge', '..........', '#.........', '##.....LLL', '#.##...L##'],
  ['Middle', '..........', '#.........', '##....L...', '#.##LLL.##'],
  ['One over', '..........', '#.........', '##.....L..', '#.##.LLL##'],
  ['Upright', '..........', '#...L.....', '##..L.....', '#.##LL..##'],
  ['Left', '..L.......', '#.L.......', '##LL......', '#.##....##'],
  ['Right', '..........', '#.....L...', '##....L...', '#.##..LL##'],
];
export function stats(rows: string[]) {
  let height = 0,
    holes = 0,
    bumps = 0;
  const heights = [...rows[0]].map((_, c) => {
    const first = rows.findIndex((row) => row[c] !== '.');
    return first < 0 ? 0 : rows.length - first;
  });
  const marks: string[] = [];
  heights.forEach((h, c) => {
    height += h;
    if (c > 0) bumps += Math.abs(h - heights[c - 1]);
    for (let r = rows.length - h; r < rows.length; r++)
      if (rows[r][c] === '.') {
        holes++;
        marks.push([r, c].join(','));
      }
  });
  return { height, holes, bumps, heights, marks };
}

function price(rows: string[]) {
  const { height, holes, bumps, marks } = stats(rows);
  // No placement in this particular puzzle completes a row.
  const score = -(50 * height + 600 * holes + 35 * bumps) / 100;
  return { height, holes, bumps, marks, score, rows };
}

function drop(rows: string[], id: number) {
  const across = id < 7;
  const x = across ? id : id - 7;
  const reach = across ? 4 : 1;
  const floor = rows.findIndex(
    (row) => row.slice(x, x + reach).includes('#') || row.slice(x, x + reach).includes('L'),
  );
  const y = (floor < 0 ? rows.length : floor) - (across ? 1 : 4);
  const next = rows.slice();
  for (let n = 0; n < 4; n++) {
    const r = y + (across ? 0 : n);
    const c = x + (across ? n : 0);
    next[r] = next[r].slice(0, c) + 'I' + next[r].slice(c + 1);
  }
  return { id, across, x, y, ...price(next) };
}

export const finalists = placements.map(([name, ...bottom]) => {
  const rows = ['..........', '..........', '..........', '..........', ...bottom];
  const replies = Array.from({ length: 17 }, (_, id) => drop(rows, id));
  const high = Math.max(...replies.map((r) => r.score));
  return { name, now: price(rows), replies, high, tied: replies.filter((r) => r.score === high) };
});
