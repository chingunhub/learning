import { pressure, counter } from './src/energy.js';

// Hold time still. Raise the chain instead.
for (const count of [2, 8, 32]) {
  console.log(count, pressure(count), counter(count, 500));
}
