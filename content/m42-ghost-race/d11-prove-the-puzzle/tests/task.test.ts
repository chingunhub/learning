import { expect } from 'expect';

import { solve } from '../src/solve.js';

import { judge } from '../src/judge.js';
const blank = '..........';
const perfect = { goal: 'perfect', queue: 'I', rows: [...Array(7).fill(blank), '###....###'] };
const spin = {
  goal: 'spin',
  queue: 'T',
  rows: [...Array(5).fill(blank), '...#......', '###...####', '####.#####'],
};
const pair = { goal: 'perfect', queue: 'OO', rows: [...Array(6).fill(blank), '##....####', '##....####'] };
function film(puzzle, path) {
  const events = [...path].flatMap((key, i) => (key === '.' ? [] : [{ frame: i + 1, key }]));
  return { start: { seed: 42, puzzle }, frames: path.length, events };
}

test(
  'Zero work is a limit, even for an easy win',
  () => {
    expect(solve(perfect, 0)).toEqual({ status: 'limit', path: '', used: 0 });
    expect(solve(perfect, 1)).toEqual({ status: 'solved', path: 'X', used: 1 });
  },
  { hint: 'A single call of routes costs one, including at the root.' },
);

test(
  'A budget cut is different from an exhausted tree',
  () => {
    expect(solve(pair, 1)).toEqual({ status: 'limit', path: '', used: 1 });
    expect(solve(pair, 2)).toEqual({ status: 'solved', path: 'XLLX', used: 2 });
    const bad = { ...perfect, rows: Array(8).fill(blank) };
    expect(solve(bad, 1)).toEqual({ status: 'impossible', path: '', used: 1 });
  },
  { hint: 'Propagate the limit without adding a move to it.' },
);

test(
  'The search has to leave a dead branch',
  () => {
    const deep = { ...spin, queue: 'JT' },
      before = structuredClone(deep);
    const answer = solve(deep, 12);
    expect(answer.used).toBeGreaterThan(2);
    expect(answer.used).toBeLessThanOrEqual(12);
    expect(answer.status).toBe('solved');
    expect(judge(film(deep, answer.path))).toBe(answer.path.length);
    expect(deep).toEqual(before);
  },
  { hint: 'If a child returns null, try the next candidate on the unchanged parent board.' },
);

test(
  'A double earns a replayable route, not just a yes',
  () => {
    const proof = solve(spin, 1);
    expect(proof).toEqual({ status: 'solved', path: 'CSCX', used: 1 });
    expect(judge(film(spin, proof.path))).toBe(4);
  },
  { hint: 'Return the keys supplied on the winning landing object.' },
);
