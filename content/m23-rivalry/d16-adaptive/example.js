import { adapt } from './src/adaptive.js';
import { scene } from './cpu/scenarios.js';

// Compare imminent danger with a guaranteed escape.
const view = { ...scene(1), incoming: 16 };
const before = { style: 'wide', age: 4 };
const a = adapt(view, [], before);
const b = adapt(view, [{ perfect: true }], a);
console.log(a, b);
