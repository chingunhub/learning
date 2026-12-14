import { listen } from './src/echo.js';

// Feed a message to the listener and see who gets a reply.
const actions = {};
const player = {
  on(type, fn) { actions[type] = fn; },
  send(text) { console.log('Player', text); },
};
const other = { send(text) { console.log('Peer', text); } };
const peers = new Set([other]);
listen(player, peers);
actions.message?.('{"kind":"ping","id":5}');
actions.message?.('{"kind":"tap","cell":2}');
actions.close?.();
console.log(peers.size);
