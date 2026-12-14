import * as meter from './src/fx.js';

// Which property reaches its cap first?
if (meter.chainSize && meter.chainShake && meter.chainColor) {
  for (const n of [1, 4, 12, 99]) {
    console.log(n, meter.chainSize(n), meter.chainShake(n), meter.chainColor(n));
  }
} else console.log('Export the three chain functions to see the meter.');
