import { round, advance } from './src/round.js';

// How many server steps fit in two uneven intervals?
const players = [{ id: 'a', name: 'Lake' }, { id: 'b', name: 'Hill' }];
const match = round({ players, rule: 'Duel' }, 42);
if (match) {
  advance(match, 35);
  advance(match, 12);
  console.log(match.ticks, match.carry);
}
