import { adapt } from '../src/adaptive.js';
import { boardFrom } from '../cpu/scenarios.js';
import { expect } from 'expect';

test(
  'Report · Adaptive waits for the garbage',
  () => {
    const grid = boardFrom(Array(10).fill('##........'));
    const plan = { style: 'wide', age: 1 };
    const calm = adapt({ grid, incoming: 4 }, [], plan);
    const alert = adapt({ grid, incoming: 5 }, [], plan);
    expect([calm.why, alert.style, alert.why]).toEqual(['stay', 'counter', 'pressure']);
  },
  { hint: 'Ask what the height would become if none of the incoming lines were cancelled.' },
);
