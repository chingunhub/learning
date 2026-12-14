import { expect } from 'expect';
import * as subject from '../src/rating.js';
const { expected, settleRatings } = subject;
function game(winner = 'a', left = 1000, right = 1000) {
  const profile = (name, rating) => ({ name, rating, won: 0, lost: 0, drawn: 0 });
  const a = profile('Master', left),
    b = profile('Perfect', right);
  const roster = new Map([
    ['a', a],
    ['b', b],
  ]);
  const room = {
    players: [{ id: 'a' }, { id: 'b' }],
    ranked: true,
    phase: 'result',
    world: { match: { outcome: { winner } } },
  };
  return { a, b, roster, room, run: () => settleRatings(room, roster) };
}

test(
  'The estimate is complementary and has the right slope',
  () => {
    expect(expected(700, 700)).toBe(0.5);
    expect(expected(1000, 1400)).toBeCloseTo(1 / 11, 8);
    expect(expected(1400, 1000)).toBeCloseTo(10 / 11, 8);
    expect(expected(981, 840) + expected(840, 981)).toBeCloseTo(1, 9);
  },
  { hint: 'Put the opponent minus the player in the exponent.' },
);

test(
  'Identical starts, one outcome and one transfer',
  () => {
    const { run, a, b, room } = game();
    expect(run()).toEqual({
      names: ['Master', 'Perfect'],
      score: 1,
      delta: 16,
      ratings: [1016, 984],
    });
    expect(room.paid).toBe(true);
    expect(run()).toBeNull();
    expect(a).toMatchObject({ won: 1, lost: 0, drawn: 0, rating: 1016 });
    expect(b).toMatchObject({ won: 0, lost: 1, drawn: 0, rating: 984 });
  },
  { hint: 'Mark this result after validating it and before changing either rating.' },
);

test(
  'Upsets and draws use the original gap',
  () => {
    for (const [winner, score, delta] of [
      ['a', 1, 29],
      ['b', 0, -3],
      [null, 0.5, 13],
    ]) {
      const { run, a, b } = game(winner, 1000, 1400);
      expect(run()).toMatchObject({ score, delta });
      expect(a.rating + b.rating).toBe(2400);
      expect(a.rating).toBe(1000 + delta);
      expect(b.rating).toBe(1400 - delta);
      expect(a.drawn).toBe(winner === null ? 1 : 0);
      expect(a.won).toBe(winner === 'a' ? 1 : 0);
      expect(b.lost).toBe(winner === 'a' ? 1 : 0);
    }
    expect(game(null).run().delta).toBe(0);
    expect(game('b', 0, 4000).run().delta).toBe(0);
  },
  {
    hint: 'Round one magnitude and move that amount between the players. A draw awards both half a point.',
  },
);

test(
  'Invalid or casual finishes have no side effects',
  () => {
    for (const mutate of [
      ({ room }) => (room.ranked = false),
      ({ room }) => (room.phase = 'live'),
      ({ room }) => (room.world = null),
      ({ room }) => (room.world.match.outcome = null),
      ({ room }) => (room.world.match.outcome.winner = 'else'),
      ({ roster }) => roster.delete('a'),
      ({ roster, a }) => roster.set('b', a),
    ]) {
      const g = game();
      mutate(g);
      const snapshot = structuredClone([g.room, g.a, g.b]);
      expect(g.run()).toBeNull();
      expect([g.room, g.a, g.b]).toEqual(snapshot);
    }
  },
  { hint: 'Validate the room, both profiles and the winning ID before writing anything.' },
);
