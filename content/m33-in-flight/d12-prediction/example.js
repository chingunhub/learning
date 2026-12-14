import { predict } from './src/predict.js';
import { scene } from './cpu/scenarios.js';

// Can your view advance past a Zone key?
const server = { ...scene(0), next: ['I'] };
const pending = ['ArrowLeft', 'v', 'ArrowRight'];
const local = predict(server, pending);
console.log(server.piece.col, local?.piece.col);
