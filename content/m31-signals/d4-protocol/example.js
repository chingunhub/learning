import { decode } from './src/protocol.js';

// An extra score appears on the wire. Does it reach the game?
const packet = { kind: 'input', round: 1, seq: 3, key: 'z', score: 40 };
console.log(decode(JSON.stringify(packet)));
packet.key = 'Pause';
console.log(decode(JSON.stringify(packet)));
