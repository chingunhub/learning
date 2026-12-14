import { order } from './src/contest.js';

// A late knockout and a spin specialist. Who leads by score?
const a = { face: 'speed', spins: 1, game: { score: 900 }, out: true };
const b = { face: 'master', spins: 4, game: { score: 700 }, out: false };
const c = { face: 'stacker', spins: 0, game: { score: 800 }, out: false };
const standings = order([a, b, c], 'score');
console.log(standings?.map(run => run.face));
