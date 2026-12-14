import { expect } from 'expect';
import * as subject from '../src/expert.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { offers } from '../src/offers.js';
import { skySearch } from '../src/budget.js';
import { pack } from '../src/patterns.js';
const twin = () => view(['######....', '######....'], 'O', 'OJL');
const seven = () =>
  view(['.....##...', '....###...', '...####...', '....###...'], 'J', 'OLOLZT', 'I', true);
const five = () => view(['#.........', '##......##', '######.###'], 'Z', 'TLJITS', 'S', true);
const lip = () => view(['###...####', '####.#####'], 'Z', 'TILOSJ');
const legal = (v) => offers(v, skySearch);
import { choose } from '../src/choose.js';

test(
  'The same preview gives Master a triple and Speed a shorter double',
  () => {
    const v = five();
    expect(subject.expert(v, 'master')).toMatchObject({ reason: 'triple', style: 'master' });
    expect(subject.expert(v, 'speed')).toMatchObject({ reason: 'double', style: 'speed' });
    for (const face of ['counter', 'wide', 'stacker'])
      expect(subject.expert(v, face)).toEqual(choose(v, face));
  },
  { hint: 'Use the style from consider, and respect the different depths and widths.' },
);

test(
  'Perfect can replace a familiar opener with a proof',
  () => {
    const v = seven();
    expect(subject.expert(v, 'perfect').reason).toBe('solve');
    const opening = { ...legal(five())[0], reason: 'Grace' };
    expect(subject.refine(five(), 'perfect', legal(five()), opening)).toEqual(opening);
    const finish = { ...opening, reason: 'finish' };
    expect(subject.refine(v, 'perfect', legal(v), finish)).toEqual(finish);
  },
  {
    hint: 'Solve beats a book, but an estimate loses to it. A short proven finish beats them both.',
  },
);

test(
  'Promises yield to immediate rewards and actual space',
  () => {
    const v = five(),
      roots = legal(v);
    const pick = roots.find((m) => !m.cleared);
    for (const change of [{ perfect: true }, { piece: { type: 'T' }, spin: 'full', cleared: 2 }]) {
      const now = { ...pick, ...change };
      expect(subject.refine(v, 'master', roots, now)).toEqual(now);
    }
    const four = { ...pick, cleared: 4 };
    expect(subject.refine(v, 'speed', roots, four)).toEqual(four);
    for (const extra of [{ incoming: 11 }, { room: 6, active: true }])
      expect(subject.refine({ ...v, ...extra }, 'master', roots, pick)).toEqual(pick);
    expect(subject.refine({ ...v, incoming: 11, active: true }, 'master', roots, pick).reason).toBe(
      'triple',
    );
  },
  { hint: 'Incoming is held back during the Zone. A low ceiling is still a physical limit.' },
);

test(
  'An outside coach can make the final call',
  () => {
    const v = five(),
      calls = [];
    const settings = Object.freeze({
      consider: (board, style, roots, pick) => {
        calls.push([style, pick.reason]);
        return { ...roots[0], reason: 'override' };
      },
    });
    expect(subject.expert(v, 'master', settings).reason).toBe('override');
    expect(calls).toEqual([['master', 'triple']]);
    expect(subject.expert(v, 'master', { searches: 0 })).toEqual(
      choose(v, 'master', { searches: 0 }),
    );
    expect(subject.expert(v, 'unknown')).toBeNull();
  },
  { hint: 'Call the original hook exactly once with the revised move. Preserve a zero budget.' },
);

test(
  'Adaptive remembers intent but still answers a threat',
  () => {
    const v = { ...five(), tactic: { style: 'master', age: 7, pursue: true } },
      old = structuredClone(v);
    const a = subject.expert(v, 'adaptive');
    expect(a).toMatchObject({
      style: 'master',
      reason: 'triple',
      intent: { age: 1, pursue: true },
    });
    const b = subject.expert({ ...v, incoming: 15 }, 'adaptive');
    expect(b).toMatchObject({ style: 'counter', intent: { pursue: false } });
    expect(v).toEqual(old);
  },
  {
    hint: 'Reset only the copy of age that you pass to choose. Use the final reason to update pursuit.',
  },
);
