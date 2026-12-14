import { enter } from './src/queue.js';

// One player is waiting for a private match.
const line = [{ id: 1, code: 'RED' }, { id: 2, code: '' }];
const result = enter(line, { id: 3, code: '' });
console.log(result, line);
