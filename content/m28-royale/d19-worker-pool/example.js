import { poolSize } from './src/pool.js';

// Test three different machines and one unknown device.
for (const cores of [2, 4, 32, undefined]) {
  const size = poolSize(cores);
  console.log(cores, size);
  console.assert(Number.isInteger(size) && size >= 1 && size <= 4, 'Bad pool size', cores, size);
}
