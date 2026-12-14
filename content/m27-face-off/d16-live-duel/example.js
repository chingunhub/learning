import { roster } from './src/roster.js';
import { step } from './src/duel.js';

// Both pilots get the same plan. Which one moves first?
const teams = [
  { id: 'red', face: 'speed' },
  { id: 'blue', face: 'master' },
];
const match = roster(teams, 13);
const ask = s => ({ style: s.face, moves: ['drop'] });
step(match, 10, [], ask);
const locks = step(match, 460, [], ask);
console.log(match.ms, locks?.map(hit => hit.from));
