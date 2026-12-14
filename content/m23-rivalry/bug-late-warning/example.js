import { adapt } from './src/adaptive.js';
import { boardFrom } from './cpu/scenarios.js';

const grid = boardFrom(Array(10).fill('##........'));
const plan = { style: 'wide', age: 1 };
const calm = adapt({ grid, incoming: 4 }, [], plan);
const alert = adapt({ grid, incoming: 5 }, [], plan);
console.log([calm.why, alert.style, alert.why]);
