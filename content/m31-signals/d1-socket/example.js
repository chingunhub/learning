import { link } from './src/link.js';

// Play the part of the browser. No network connection here.
const wire = {
  readyState: 0, bufferedAmount: 0,
  addEventListener() {}, send: console.log, close() {},
};
function TestSocket() { return wire; }
const client = link('practice', {}, TestSocket);
if (client) {
  console.log(client.send('too early'));
  wire.readyState = 1;
  console.log(client.send('ready'));
  wire.bufferedAmount = 70000;
  console.log(client.send('busy'));
}
