import { consider } from './src/tactics.js';

// Another route can empty the field. Is it worth switching?
const pick = { moves: ['left', 'drop'], cleared: 0 };
const other = {
  perfect: true, cleared: 1, spin: 'none', moves: ['drop'],
  stats: { heights: [0, 0], height: 0, bumpiness: 0, holes: 0 },
};
const choice = consider({}, 'wide', [pick, other], pick);
console.log(choice?.moves, choice?.reason);
