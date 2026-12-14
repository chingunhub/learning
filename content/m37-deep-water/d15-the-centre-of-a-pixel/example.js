import { point, ink } from './src/pixels.js';

const [x, y] = point(4, 1, 8, 4);
const radius = .2;
const distance = Math.hypot(x, y) - radius;
console.log(x, y, ink(distance, .06));
