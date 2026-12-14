import { message } from './src/identity.js';

// Only the practice challenge changes. Which bytes change with it?
const a = message('Kai', 'round-A');
const b = message('Kai', 'round-B');
const read = new TextDecoder();
if (a && b) console.log(read.decode(a), read.decode(b));
