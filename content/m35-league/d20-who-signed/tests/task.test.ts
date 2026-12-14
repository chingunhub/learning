import { expect } from 'expect';
import * as subject from '../src/proof.js';
import { device, prove } from '../src/identity.js';
const { registry } = subject;
function pending() {
  const players = new Map(),
    jobs = [];
  let t = 0,
    n = 0;
  const r = registry(
    players,
    () => 'nonce' + ++n,
    (...args) => new Promise((resolve) => jobs.push({ args, resolve })),
    () => t,
  );
  return {
    r,
    players,
    jobs,
    at: (now) => {
      t = now;
    },
  };
}

test(
  'A real proof creates a profile, then returns the same one',
  async () => {
    const players = new Map();
    const r = registry(players);
    const a = await device(),
      b = await device();
    const nonce = r.ask('a', 'Lake', a.publicKey);
    expect(typeof nonce).toBe('string');
    expect(players.size).toBe(0);
    const proof = await prove(a.signer, 'Lake', nonce);
    const person = await r.finish('a', proof);
    expect(person).toEqual({
      name: 'Lake',
      publicKey: a.publicKey,
      rating: 1000,
      won: 0,
      lost: 0,
      drawn: 0,
    });
    expect(person).toBe(players.get('lake'));
    person.rating = 1212;
    expect(await r.finish('a', proof)).toBeNull();
    expect(r.ask('b', 'LaKE', b.publicKey)).toBeNull();
    const again = r.ask('b', 'LaKE', a.publicKey);
    expect(await r.finish('b', await prove(a.signer, 'LaKE', again))).toBe(person);
    expect(players.get('lake').rating).toBe(1212);
  },
  {
    hint: 'Save a public profile only after a valid signature. Return the existing object on a later visit.',
  },
);

test(
  'The slower of two first registrations cannot replace the faster one',
  async () => {
    const { r, players, jobs } = pending();
    r.ask(1, 'Sky', 'red');
    r.ask(2, 'sky', 'blue');
    const one = r.finish(1, 'a'),
      two = r.finish(2, 'b');
    expect(jobs[0].args).toEqual(['red', 'Sky', 'nonce1', 'a']);
    jobs[1].resolve(true);
    const winner = await two;
    jobs[0].resolve(true);
    expect(await one).toBeNull();
    expect(players.size).toBe(1);
    expect(players.get('sky')).toBe(winner);
    expect(winner.publicKey).toBe('blue');
  },
  {
    hint: 'The deciding lookup must happen after await. A second valid signature can still have the wrong key.',
  },
);

test(
  'An in-flight request is single use and can be superseded',
  async () => {
    const { r, players, jobs } = pending();
    r.ask(1, 'Sky', 'one');
    const older = r.finish(1, 'a');
    expect(await r.finish(1, 'b')).toBeNull();
    expect(jobs).toHaveLength(1);
    r.ask(1, 'Snow', 'two');
    jobs[0].resolve(true);
    expect(await older).toBeNull();
    const newer = r.finish(1, 'c');
    expect(jobs[1].args[1]).toBe('Snow');
    r.drop(1);
    jobs[1].resolve(true);
    expect(await newer).toBeNull();
    expect(players.size).toBe(0);
  },
  {
    hint: 'Mark busy before waiting. Compare request object identity before deleting or committing.',
  },
);

test(
  'Reject expiry on both sides of the wait and consume failed proofs',
  async () => {
    const { r, players, jobs, at } = pending();
    r.ask(1, 'Sky', 'red');
    at(30000);
    expect(await r.finish(1, 'a')).toBeNull();
    expect(jobs).toHaveLength(0);
    r.ask(1, 'Sky', 'red');
    const f = r.finish(1, 'a');
    at(60000);
    jobs[0].resolve(true);
    expect(await f).toBeNull();
    r.ask(1, 'Sky', 'red');
    const g = r.finish(1, 'a');
    jobs[1].resolve(false);
    expect(await g).toBeNull();
    expect(await r.finish(1, 'b')).toBeNull();
    expect(players.size).toBe(0);
  },
  {
    hint: 'Check the deadline before and after the async operation. A failed proof gets no second chance.',
  },
);

test(
  'Invalid fields and a full league do not create players',
  async () => {
    const players = new Map(
      Array.from({ length: 64 }, (_, i) => ['user' + i, { publicKey: 'one' }]),
    );
    const r = registry(
      players,
      () => 'nonce',
      async () => true,
    );
    for (const value of ['x', 'bad name', 'a'.repeat(15), 42])
      expect(r.ask('a', value, 'red')).toBeNull();
    for (const key of ['', 'b'.repeat(101), false]) expect(r.ask('a', 'Lake', key)).toBeNull();
    r.ask('a', 'Lake', 'red');
    expect(await r.finish('a', 'valid')).toBeNull();
    r.ask('b', 'User4', 'one');
    expect(await r.finish('b', 'valid')).toBe(players.get('user4'));
    r.ask('b', 'User4', 'one');
    expect(await r.finish('b', 'x'.repeat(101))).toBeNull();
  },
  { hint: 'Limit new entries at 64. An existing player can still sign back in.' },
);
