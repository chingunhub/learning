import { advance } from './src/director.js';

// A small clear interrupts a perfect clear. Who gets the sign?
const fresh = { marks: [], title: '' };
const perfect = advance(fresh, 0, { rows: 2, perfect: true });
const single = { spin: 'none', rows: 1 };
if (perfect) {
  const both = advance(perfect, 500, single);
  console.log(both?.title);
  if (both) console.log(advance(both, 500)?.title);
}
