import { expect } from 'expect';
import * as subject from '../src/choose.js';
import { createPiece } from '../engine/pieces.js';
import { boardFrom } from '../cpu/scenarios.js';
const triple = ['....#.....', '..........', '####.#####', '###..#####', '####.#####'];
const double = ['...#......', '###...####', '####.#####'];
const mini = ['###..#####', '####.#####'];

function view(rows = [], type = 'T', next = '', hold = null, canHold = false) {
  return { grid: boardFrom(rows), piece: createPiece(type), next: [...next], hold, canHold };
}
import { seededGame, readTurn, playInputs } from '../cpu/turn.js';
import { trace } from '../src/evidence.js';

test(
  'Stacker rewards a flat nine-column wall and pays for blocked squares',
  () => {
    const roots = [
      {
        id: 1,
        cleared: 0,
        stats: { heights: [4, 4, 4, 4, 4, 4, 4, 4, 4, 2], holes: 0, bumpiness: 2 },
      },
      {
        id: 2,
        cleared: 0,
        stats: { heights: [4, 4, 4, 4, 4, 4, 4, 4, 4, 0], holes: 0, bumpiness: 4 },
      },
    ];
    expect(subject.stacker(roots)).toMatchObject({ id: 2, value: 0 });
    expect(subject.stacker([])).toBeNull();
  },
  {
    hint: 'Only the nine building columns contribute to the platform. The full board still contributes its bumpiness.',
  },
);

test(
  'Choose produces one legal move and an independent work report for all seven',
  () => {
    expect(subject.cast).toEqual([
      'master',
      'perfect',
      'wide',
      'speed',
      'counter',
      'stacker',
      'adaptive',
    ]);
    for (const name of subject.cast) {
      const g = seededGame(2);
      const v = { ...readTurn(g), next: g.queue.slice(0, 6) };
      const original = JSON.stringify(v);
      const result = subject.choose(v, name);
      expect(JSON.stringify(v)).toBe(original);
      expect(result.work.used).toBeGreaterThanOrEqual(2);
      expect(result.work.used).toBeLessThanOrEqual(7);
      expect(typeof result.reason).toBe('string');
      expect(result.style).toBe(name === 'adaptive' ? 'perfect' : name);
      expect(result.intent?.style ?? null).toBe(name === 'adaptive' ? 'perfect' : null);
      expect(playInputs(g, result.moves)).toBe(true);
      if (name === 'master') expect(result.reason).toBe('blueprint');
    }
  },
  {
    hint: "Get roots from the shared meter. Keep each turn's answer separate from its predicted future.",
  },
);

test(
  'Opening a book does not spend its roof on a single',
  () => {
    const g = seededGame(2);
    for (let placed = 0; placed < 7 && !g.lines; placed++) {
      const decision = subject.choose(
        { ...readTurn(g), next: g.queue.slice(0, 6), placed },
        'master',
      );
      expect(playInputs(g, decision.moves)).toBe(true);
    }
    expect(g.lines).toBe(2);
    expect(g.spins).toBe(1);
  },
  {
    hint: 'Check for the opening before taking a smaller spin. A full double can interrupt the book.',
  },
);

test(
  'The held T wins over a weaker plan, even for an Adaptive bot',
  () => {
    for (const face of ['speed', 'master', 'adaptive']) {
      const v = view(triple, 'O', 'SJL', 'T', true);
      const answer = subject.choose(v, face);
      expect(answer.moves[0]).toBe('hold');
      expect(trace(v.grid, createPiece('T'), answer.moves.slice(1)).spin).toBe('full');
      expect(answer.style).toBe(face === 'speed' ? 'speed' : 'master');
    }
  },
  {
    hint: 'Give the hold branch a full search. Adaptive returns the chosen policy and its intent.',
  },
);

test(
  "Zero is a budget and unavailable moves aren't guesses",
  () => {
    expect(subject.choose(view(), 'stacker', { searches: 0 })).toMatchObject({
      work: { used: 0, cheap: 1 },
    });
    expect(subject.choose(view(), 'alien')).toBeNull();
    expect(subject.choose(view(Array(20).fill('##########')), 'master')).toBeNull();
  },
  { hint: 'Use nullish defaults and reject a missing player or an empty list.' },
);

test(
  'A battle can ask for a second opinion without a second move search',
  () => {
    let called = 0;
    const v = view();
    const result = subject.choose(v, 'stacker', {
      consider: (snapshot, style, roots, pick) => {
        called++;
        expect(snapshot).toEqual(v);
        expect(style).toBe('stacker');
        expect(roots.length).toBeGreaterThan(1);
        expect(pick.moves.at(-1)).toBe('drop');
        return { ...roots.at(-1), reason: 'interrupt' };
      },
    });
    expect(called).toBe(1);
    expect(result.reason).toBe('interrupt');
  },
  {
    hint: 'Call settings.consider with the view, style, existing roots and pick before packaging the answer.',
  },
);
