import * as points from './src/score.js';

// Which labels survive when you change 'mini' to 'none'?
const landing = {
  type: 'T', spin: 'mini', rows: 2, chain: 4, combo: 2, perfect: false,
};
if (points.describeLanding) console.log(points.describeLanding(landing));
else console.log('Export describeLanding to see your callouts.');
