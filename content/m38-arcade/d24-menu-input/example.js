import { destination } from './src/navigation.js';
const titles = ['Zone', 'Duel', 'Battle royale'];
let i = 0;
for (const key of ['ArrowUp', 'Home', 'ArrowRight', 'Enter']) {
  const next = destination(titles.length, i, key);
  if (next !== null) i = next;
  console.log(key, titles[i]);
}
