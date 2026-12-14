import { rates } from './splits.js';

export function ledger() {
  return {
    clears: [0, 0, 0, 0],
    spins: {},
    minis: 0,
    perfect: 0,
    combo: 0,
    b2b: 0,
    releases: 0,
    deepest: 0,
    spike: 0,
    last: null,
  };
}

export function log(book, hit, burst) {
  const n = hit.note;
  book.spike = Math.max(book.spike, hit.sent);
  if (n) {
    book.combo = Math.max(book.combo, n.combo);
    book.b2b = Math.max(book.b2b, n.chain);
    if (n.perfect) book.perfect++;
    if (n.rows) {
      book.clears[n.rows - 1]++;
      if (n.spin === 'mini') book.minis++;
      if (n.spin === 'full') {
        const key = n.type + n.rows;
        book.spins[key] = (book.spins[key] ?? 0) + 1;
      }
    }
  }
  if (burst && burst !== book.last && burst.at === hit.at) {
    book.last = burst;
    book.releases++;
    book.deepest = Math.max(book.deepest, burst.lines);
  }
}

export function report(seat, book, ms) {
  const time = seat.ended ?? ms;
  const { game, stats, placed, rank, id } = seat;
  const { last, ...detail } = book;
  return {
    ...detail,
    clears: book.clears.slice(),
    spins: { ...book.spins },
    rank,
    id,
    time,
    placed,
    score: game.score,
    lines: game.lines,
    ...stats,
    ...rates(placed, game.lines, time),
    apm: time > 0 ? (stats.sent * 60000) / time : 0,
    efficiency: placed > 0 ? stats.sent / placed : 0,
  };
}
