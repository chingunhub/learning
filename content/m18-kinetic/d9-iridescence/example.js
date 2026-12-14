import { shade } from './src/light.js';

// Same point on the rim, opposite surface directions.
const light = shade(0.1, -0.6, -0.8);
const shadow = shade(0.1, 0.6, 0.8);
console.log(light, shadow);
