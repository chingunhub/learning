import { pack } from './src/current.js';
const bytes = new Uint8Array(8);
const flat = (x, time, heat, layer) => [x, heat, 1 - x][layer];
pack(bytes, 0, .4, flat);
console.log(...bytes);
