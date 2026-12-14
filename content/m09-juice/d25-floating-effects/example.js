import { createFx, addLandingFx, updateFx } from './src/fx.js';

// Advance one effect twice. Does it disappear on time?
const fx = createFx(() => 0.5);
if (fx) {
  addLandingFx(fx, { rows: 2, spin: 'none', col: 2, row: 17 });
  updateFx(fx, 100);
  console.log(fx.items);
  updateFx(fx, 2000);
  console.log(fx.items);
}
