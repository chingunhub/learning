import { firstChange } from './src/difference.js';

const a = [4, 4, 3, 4, 4];
const b = [4, 4, 4, 4, 4];
const read = (list) => (frame) => ({ column: list[frame], score: 0 });
console.log(firstChange(0, 4, read(a), read(b)));
