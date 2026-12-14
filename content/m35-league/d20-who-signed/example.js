import { registry } from './src/proof.js';

// Use a pretend clock and a verifier that only records this exercise.
const players = new Map();
const verify = async (key, name, nonce, reply) => reply === 'sample';
const desk = registry(players, () => 'prompt', verify, () => 200);
if (desk) {
  desk.ask(1, 'Kai', 'demo-public');
  const first = await desk.finish(1, 'sample');
  const again = await desk.finish(1, 'sample');
  console.log(first?.name, again, players.size);
  console.assert(first?.name === 'Kai', 'First claim was rejected');
  console.assert(again === null, 'Accepted one reply twice');
}
