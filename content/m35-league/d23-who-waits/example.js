import { pairRanked } from './src/ladder.js';

// One player has had a long wait. The other just arrived.
const line = [
  { id: 'A', rating: 980, since: 0 },
  { id: 'B', rating: 1150, since: 8000 },
];
console.log(pairRanked(line, 8000));
console.log(pairRanked(line, 17000));
