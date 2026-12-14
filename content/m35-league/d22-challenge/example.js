import { offers } from './src/challenge.js';

// Try 20000 instead of 19999.
const desk = offers(() => 'invitation');
const allowed = () => true;
if (desk) {
  const key = desk.offer('Ari', 'Min', 0, allowed);
  const match = desk.answer('Min', key, true, 19999, allowed);
  console.log(match, desk.list('Ari', 20000));
}
