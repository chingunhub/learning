import { makeBudget } from './src/budget.js';
import { scene } from './cpu/scenarios.js';

// Spend one search ticket, then ask to search again.
const { grid, piece } = scene(1);
const meter = makeBudget(1);
if (meter) {
  meter.search(grid, piece);
  meter.search(grid, piece);
  console.log(meter.report());
}
