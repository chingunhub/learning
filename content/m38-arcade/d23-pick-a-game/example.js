import { choices } from './src/directory.js';

const games = [
  { id: 'sprint', group: 'solo' },
  { id: 'duel', group: 'battle' },
  { id: 'dig', group: 'solo' },
];
for (const last of ['dig', 'duel']) {
  console.log(choices(games, 'solo', last));
}
