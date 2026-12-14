import { cancel, waiting } from './src/packets.js';

const queue = [
  { from: 'West', lines: 3, gap: 0, at: 800 },
  { from: 'East', lines: 5, gap: 8, at: 900 },
];
const result = cancel(queue, 4);
console.log([result.cancelled, result.outgoing, waiting(result.pending), result.pending[0]?.gap]);
