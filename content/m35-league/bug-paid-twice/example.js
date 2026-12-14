import { settleRatings } from './src/rating.js';

const a = { name: 'Lake', rating: 1000, won: 0 };
const b = { name: 'Reef', rating: 1000, lost: 0 };
const roster = new Map([[1, a], [2, b]]);
const room = {
  players: [{ id: 1 }, { id: 2 }],
  ranked: true, phase: 'result', paid: false,
  world: { match: { outcome: { winner: 1 } } },
};
const award = settleRatings(room, roster);
const again = settleRatings(room, roster);
console.log([award.delta, again, a.rating, b.rating, a.won, b.lost]);
