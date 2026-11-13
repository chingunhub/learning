import { expect } from 'expect';
import * as bag from '../src/bag.js';
import { COLS, ROWS } from '../src/config.js';
import * as gameFile from '../src/game.js';
import { createRandom } from '../src/random.js';

const LETTERS = ['I', 'O', 'T', 'S', 'Z', 'J', 'L'];
const sorted = (list) => [...list].sort().join('');
const ALL = sorted(LETTERS);

/** Run fn with Math.random switched off, to show that nothing reaches for it. */
function withoutMathRandom(fn) {
  const real = Math.random;
  Math.random = () => {
    throw new Error('Math.random was called. Use the random function you were given.');
  };
  try {
    return fn();
  } finally {
    Math.random = real;
  }
}

// ---------- shuffle ----------

test('shuffle returns a new array with the same items', () => {
  const items = [1, 2, 3, 4, 5, 6, 7];
  const mixed = bag.shuffle(items, createRandom(1));
  expect(Array.isArray(mixed)).toBe(true);
  expect(mixed).not.toBe(items);
  expect([...mixed].sort()).toEqual([1, 2, 3, 4, 5, 6, 7]);
}, { hint: 'Copy the items first ([...items]), shuffle the copy, and return it. Nothing may be lost or doubled: only the order changes.' });

test('shuffle leaves the original in order', () => {
  const items = ['a', 'b', 'c', 'd', 'e'];
  bag.shuffle(items, createRandom(2));
  expect(items).toEqual(['a', 'b', 'c', 'd', 'e']);
}, { hint: 'All the swapping happens in the copy. The array you were given is only read.' });

test('shuffle does mix the order', () => {
  const items = Array.from({ length: 20 }, (_, i) => i);
  const results = [1, 2, 3, 4, 5].map((seed) => bag.shuffle(items, createRandom(seed)).join(','));
  expect(results.every((r) => r !== items.join(','))).toBe(true);
  expect(new Set(results).size).toBe(5);
}, { hint: 'Five different seeds should give five different orders of twenty items. If they are all the same, the random function you were given is not being used.' });

test('shuffle gets all its luck from the random it is given', () => {
  const items = [1, 2, 3, 4, 5, 6, 7];
  const first = withoutMathRandom(() => bag.shuffle(items, createRandom(99)));
  const again = withoutMathRandom(() => bag.shuffle(items, createRandom(99)));
  expect(again).toEqual(first);
}, { hint: 'Call random(), the parameter, and never Math.random(). Two fresh random functions from the same seed give the same numbers, so the two shuffles must match.' });

test('shuffle handles short lists', () => {
  expect(bag.shuffle([], createRandom(1))).toEqual([]);
  expect(bag.shuffle(['x'], createRandom(1))).toEqual(['x']);
}, { hint: 'With nothing to swap, the loop should simply not run, and the copy comes back as it is.' });

test('shuffle is fair: every order of three items comes up equally often', () => {
  const random = createRandom(2024);
  const counts = {};
  const RUNS = 60000;
  for (let i = 0; i < RUNS; i++) {
    const key = bag.shuffle(['a', 'b', 'c'], random).join('');
    counts[key] = (counts[key] ?? 0) + 1;
  }
  expect(Object.keys(counts).sort()).toEqual(['abc', 'acb', 'bac', 'bca', 'cab', 'cba']);
  // Each of the six orders should come up about 10,000 times.
  const off = Object.entries(counts).filter(([, n]) => Math.abs(n - RUNS / 6) > 500);
  expect(off).toEqual([]);
}, { hint: 'Some orders came up far more often than others. Walk from the last position back, and swap position i with a random position from 0 to i: Math.floor(random() * (i + 1)). Picking from the whole list, or sorting with a random answer, is not fair.' });

// ---------- fillQueue ----------

test('fillQueue puts one of each piece into an empty queue', () => {
  const queue = [];
  bag.fillQueue(queue, createRandom(3));
  expect(queue.length).toBe(7);
  expect(sorted(queue)).toBe(ALL);
}, { hint: 'While the queue holds fewer than seven letters, push a shuffled bag of TYPES onto it: queue.push(...shuffle(TYPES, random)). The dots matter.' });

test('fillQueue changes the queue it was given', () => {
  const queue = [];
  const same = queue;
  bag.fillQueue(queue, createRandom(3));
  expect(same.length).toBe(7);
  expect(queue.every((item) => typeof item === 'string')).toBe(true);
}, { hint: 'Push onto the queue you were handed: do not build a new array. And every item in it must be a letter, not an array of letters.' });

test('fillQueue leaves a queue of seven or more alone', () => {
  const seven = ['T', 'T', 'T', 'T', 'T', 'T', 'T'];
  bag.fillQueue(seven, createRandom(3));
  expect(seven).toEqual(['T', 'T', 'T', 'T', 'T', 'T', 'T']);
  const nine = ['S', 'S', 'S', 'S', 'S', 'S', 'S', 'S', 'S'];
  bag.fillQueue(nine, createRandom(3));
  expect(nine.length).toBe(9);
}, { hint: 'Only a queue with fewer than seven letters gets a bag. Seven is enough.' });

test('fillQueue adds a whole bag behind what is already there', () => {
  const queue = ['S', 'S', 'S'];
  bag.fillQueue(queue, createRandom(4));
  expect(queue.length).toBe(10);
  expect(queue.slice(0, 3)).toEqual(['S', 'S', 'S']);
  expect(sorted(queue.slice(3))).toBe(ALL);
  const six = ['O', 'O', 'O', 'O', 'O', 'O'];
  bag.fillQueue(six, createRandom(4));
  expect(six.length).toBe(13);
  expect(sorted(six.slice(6))).toBe(ALL);
}, { hint: 'Bags are never split: all seven letters join at the back, even when the queue was only one short.' });

test('fillQueue shuffles each bag, with the random it is given', () => {
  const orders = new Set();
  for (let seed = 1; seed <= 8; seed++) {
    const queue = [];
    withoutMathRandom(() => bag.fillQueue(queue, createRandom(seed)));
    orders.add(queue.join(''));
  }
  expect(orders.size).toBeGreaterThan(4);
}, { hint: 'Each bag is shuffle(TYPES, random): pass the random on. Pushing TYPES as it is would deal the same order every time.' });

// ---------- takeNext ----------

test('takeNext returns the letter at the front and removes it', () => {
  const queue = ['T', 'I', 'S', 'O', 'Z', 'L', 'J', 'T'];
  expect(bag.takeNext(queue, createRandom(5))).toBe('T');
  expect(queue).toEqual(['I', 'S', 'O', 'Z', 'L', 'J', 'T']);
  expect(bag.takeNext(queue, createRandom(5))).toBe('I');
}, { hint: 'queue.shift() removes the first item and gives it to you. Return it.' });

test('takeNext works on an empty queue', () => {
  const queue = [];
  const first = bag.takeNext(queue, createRandom(6));
  expect(LETTERS).toContain(first);
  expect(queue.length).toBe(6);
  expect(sorted([first, ...queue])).toBe(ALL);
}, { hint: 'Top the queue up with fillQueue before taking from it, so there is always something at the front.' });

test('takeNext never lets the queue run low', () => {
  const queue = [];
  const random = createRandom(7);
  for (let i = 0; i < 50; i++) {
    bag.takeNext(queue, random);
    expect(queue.length).toBeGreaterThanOrEqual(6);
  }
}, { hint: 'Fill first, then take. After every take the queue should still hold at least six, so the game can show the next five.' });

test('the pieces come out in bags: every seven are one of each', () => {
  const queue = [];
  const random = createRandom(8);
  const dealt = [];
  for (let i = 0; i < 70; i++) dealt.push(bag.takeNext(queue, random));
  for (let i = 0; i < 70; i += 7) expect(sorted(dealt.slice(i, i + 7))).toBe(ALL);
  // And so the wait for any one piece is never longer than 12 others.
  const longs = dealt.map((t, i) => (t === 'I' ? i : -1)).filter((i) => i >= 0);
  const gaps = longs.slice(1).map((at, i) => at - longs[i] - 1);
  expect(Math.max(...gaps)).toBeLessThanOrEqual(12);
}, { hint: 'If a group of seven has a repeat, a bag was split or not built from all seven TYPES. Each bag goes into the queue whole, in its shuffled order.' });

// ---------- createGame ----------

test('createGame keeps the random it is given, and a queue', () => {
  const random = createRandom(9);
  const game = gameFile.createGame(random);
  expect(game.random).toBe(random);
  expect(Array.isArray(game.queue)).toBe(true);
  expect(game.queue.length).toBeGreaterThanOrEqual(6);
  expect(game.queue.every((t) => LETTERS.includes(t))).toBe(true);
}, { hint: 'createGame(random) stores the function as game.random and an array of letters as game.queue.' });

test('the first piece comes out of the bag', () => {
  const firsts = new Set();
  for (let seed = 1; seed <= 12; seed++) {
    const game = withoutMathRandom(() => gameFile.createGame(createRandom(seed)));
    firsts.add(game.piece.type);
    expect(game.piece.row).toBe(0);
    // The piece in play and the next six are the first bag: one of each.
    expect(sorted([game.piece.type, ...game.queue.slice(0, 6)])).toBe(ALL);
  }
  expect(firsts.size).toBeGreaterThan(2);
}, { hint: 'The first piece is createPiece(takeNext(queue, random)), not always a T. Make the queue first, take from it, then build the game object with both.' });

test('createGame with no argument still works', () => {
  const game = gameFile.createGame();
  expect(game.random).toBe(Math.random);
  expect(LETTERS).toContain(game.piece.type);
  expect(game.queue.length).toBeGreaterThanOrEqual(6);
  expect({ lines: game.lines, over: game.over, dropTimer: game.dropTimer }).toEqual({ lines: 0, over: false, dropTimer: 0 });
}, { hint: 'Give the parameter a default: function createGame(random = Math.random). The fields from earlier drills all stay.' });

test('the same seed deals the same game', () => {
  const a = gameFile.createGame(createRandom(1234));
  const b = gameFile.createGame(createRandom(1234));
  expect(b.piece.type).toBe(a.piece.type);
  expect(b.queue).toEqual(a.queue);
  for (let i = 0; i < 20; i++) {
    gameFile.landPiece(a);
    gameFile.landPiece(b);
    a.grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
    b.grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(null));
    expect(b.piece.type).toBe(a.piece.type);
  }
}, { hint: 'Every bit of luck has to come from game.random. If Math.random is called anywhere but as the default in createGame, two games from one seed drift apart.' });

// ---------- landPiece ----------

test('landPiece brings the front of the queue into play', () => {
  const game = gameFile.createGame(createRandom(11));
  const expected = game.queue[0];
  const second = game.queue[1];
  withoutMathRandom(() => gameFile.landPiece(game));
  expect(game.piece.type).toBe(expected);
  expect(game.piece.row).toBe(0);
  expect(game.queue[0]).toBe(second);
}, { hint: 'In landPiece, the new piece is createPiece(takeNext(game.queue, game.random)). randomType is not used any more.' });

test('a whole game deals in bags', () => {
  const game = gameFile.createGame(createRandom(12));
  const dealt = [game.piece.type];
  for (let i = 0; i < 41; i++) {
    gameFile.landPiece(game);
    game.grid = Array.from({ length: ROWS }, () => new Array(COLS).fill(null)); // keep the well empty
    game.over = false;
    dealt.push(game.piece.type);
    expect(game.queue.length).toBeGreaterThanOrEqual(6);
  }
  for (let i = 0; i < 42; i += 7) expect(sorted(dealt.slice(i, i + 7))).toBe(ALL);
}, { hint: 'Both places that make a piece, createGame and landPiece, take their letter from the same queue with takeNext.' });

test('landPiece still locks, clears and counts', () => {
  const game = gameFile.createGame(createRandom(13));
  game.piece = { type: 'O', shape: [[1, 1], [1, 1]], color: '#7bd389', rotation: 0, row: ROWS - 2, col: 0 };
  for (let col = 2; col < COLS; col++) {
    game.grid[ROWS - 1][col] = '#f2a65a';
    game.grid[ROWS - 2][col] = '#f2a65a';
  }
  gameFile.landPiece(game);
  expect(game.lines).toBe(2);
  expect(game.grid.flat().every((cell) => cell === null)).toBe(true);
}, { hint: 'Only where the new piece comes from changes. Lock, clear, count and the game-over check stay as they were.' });
