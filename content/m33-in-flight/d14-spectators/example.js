import { gallery } from './src/observe.js';

// One public match, one private match, one lobby.
const players = [{ id: 'a', name: 'Lake' }, { id: 'b', name: 'Hill' }];
const rooms = new Set([
  { number: 1, players, phase: 'live', code: '', rule: 'Zone' },
  { number: 2, players, phase: 'live', code: 'BLUE', rule: 'Duel' },
  { number: 3, players, phase: 'lobby', code: '', rule: 'Duel' },
]);
const seats = gallery({ rooms, find() {}, waiting: () => [] });
console.log(seats?.list());
