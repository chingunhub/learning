import { settleRatings } from '../src/rating.js';
import { expect } from 'expect';

test(
  'Report · One match, two wins',
  () => {
    const a = { name: 'Lake', rating: 1000, won: 0 };
    const b = { name: 'Reef', rating: 1000, lost: 0 };
    const roster = new Map([
      [1, a],
      [2, b],
    ]);
    const room = {
      players: [{ id: 1 }, { id: 2 }],
      ranked: true,
      phase: 'result',
      paid: false,
      world: { match: { outcome: { winner: 1 } } },
    };
    const award = settleRatings(room, roster);
    const again = settleRatings(room, roster);
    expect([award.delta, again, a.rating, b.rating, a.won, b.lost]).toEqual([
      16,
      null,
      1016,
      984,
      1,
      1,
    ]);
  },
  { hint: 'The rating formula worked the first time. The report concerns how often it ran.' },
);
