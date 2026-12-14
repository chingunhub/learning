import { director } from './src/director.js';

// Put two players through the same queue, one message at a time.
const host = director(71);
if (host) {
  host.handle('a', { kind: 'join', name: 'Ari', code: '' });
  console.log(host.waiting());
  host.handle('b', { kind: 'join', name: 'Min', code: '' });
  console.log(host.waiting(), host.find('b')?.phase);
}
