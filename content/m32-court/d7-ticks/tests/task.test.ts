import { expect } from 'expect';
import * as subject from '../src/round.js';
const player = (id, code = '') => ({ id, name: 'Player_' + id, code });
const pair = () => [player('a'), player('b')];
import { table } from '../src/lobby.js';
const match = (rule = 'Duel') => ({ ...table(pair(), 1), rule, phase: 'live' });

test(
  'Both players share a bag order and keep independent games',
  () => {
    const world = subject.round(match('Zone'), 41);
    const [a, b] = world.match.seats;
    expect([a.id, b.id]).toEqual(['a', 'b']);
    expect([a.face, b.face]).toEqual(['master', 'perfect']);
    expect(a.human && b.human && a.useZone && b.useZone).toBe(true);
    expect(a.game.queue).toEqual(b.game.queue);
    expect(a.game.grid[19]).not.toBe(b.game.grid[19]);
    expect(subject.round(match(), 41).match.seats[0].useZone).toBe(false);
  },
  { hint: 'Use roster with the same seed. Set both human flags explicitly.' },
);

test(
  'Elapsed time can span several ticks with a remainder',
  () => {
    const world = subject.round(match(), 4),
      seen = [];
    expect(subject.advance(world, 5)).toEqual([]);
    expect(
      subject.advance(
        world,
        40,
        (t) => {
          seen.push('read' + t);
          return [];
        },
        (t, events) => seen.push([t, events]),
      ),
    ).toEqual([]);
    expect(seen).toEqual(['read1', [1, []], 'read2', [2, []]]);
    expect(world).toMatchObject({ ticks: 2, carry: 5, match: { ms: 40 } });
  },
  { hint: 'One callback per tick, in order. Give step exactly tickMs each time.' },
);

test(
  'Two simultaneous quads cross without cancelling',
  () => {
    const world = subject.round(match('Crossfire'), 6);
    const hits = subject.advance(world, 20, () => [' ', ' ']);
    expect(hits.map((h) => [h.sent, h.cancelled, h.at])).toEqual([
      [4, 0, 20],
      [4, 0, 20],
    ]);
    expect(world.match.seats.map((s) => s.pending[0].lines)).toEqual([4, 4]);
  },
  { hint: 'Call step once with both inputs. Use the Four rehearsal on both boards.' },
);

test(
  'Changing only the tick boundary changes the result',
  () => {
    const world = subject.round(match('Crossfire'), 6);
    const events = subject.advance(world, 40, (t) => (t === 1 ? [' '] : [undefined, ' ']));
    expect(events.map((h) => [h.sent, h.cancelled, h.at])).toEqual([
      [4, 0, 20],
      [0, 4, 40],
    ]);
    expect(world.match.seats[1].pending).toEqual([]);
  },
  { hint: 'Read again for the second tick. Earlier packets can be cancelled.' },
);

test(
  'A stalled clock has a limit and an outcome is final',
  () => {
    const world = subject.round(match(), 4);
    for (const dt of [Infinity, NaN, -10, 7, 520]) subject.advance(world, dt);
    expect(world).toMatchObject({ ticks: 10, carry: 7, match: { ms: 200 } });
    world.match.seats[0].game.over = true;
    subject.advance(world, 120);
    expect(world.ticks).toBe(11);
    const carry = world.carry;
    expect(
      subject.advance(world, 80, () => {
        throw Error('after finish');
      }),
    ).toEqual([]);
    expect(world.carry).toBe(carry);
  },
  { hint: 'Cap just the new time. Stop spending as soon as match.outcome exists.' },
);
