import { meter } from './src/latency.js';

const wire = meter();
let result;
for (const delay of [8, 101, 28]) {
  const ping = wire.ping(0);
  result = wire.reply({ kind: 'pong', id: ping.id }, delay);
}
console.log([result.ms, result.median, result.spread, result.samples]);
