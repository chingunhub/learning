import { expect } from 'expect';
import { createScoreStorage } from '../score-storage.js';
import * as bestFile from '../src/best.js';
import { BEST_KEY } from '../src/config.js';

const NONE = { score: 0, lines: 0 };

/** A pretend storage that works: a cupboard with a record of what was asked of it. */
function fakeStorage(initial = {}) {
  const items = new Map(Object.entries(initial));
  const calls = { getItem: 0, setItem: 0 };
  return {
    calls,
    items,
    getItem(key) {
      calls.getItem += 1;
      return items.has(key) ? items.get(key) : null;
    },
    setItem(key, value) {
      calls.setItem += 1;
      items.set(key, String(value));
    },
  };
}
/** A storage holding this text under the best-score key. */
const holding = (text) => fakeStorage({ [BEST_KEY]: text });
/** A storage that refuses everything, as some private windows do. */
function brokenStorage() {
  return {
    getItem() {
      throw new Error('The storage is switched off.');
    },
    setItem() {
      throw new Error('The storage is full.');
    },
  };
}
/** A storage that can be read and not written. */
function readOnlyStorage(text) {
  const storage = holding(text);
  storage.setItem = () => {
    storage.calls.setItem += 1;
    throw new Error('The storage is full.');
  };
  return storage;
}

// ---------- loadBest ----------

test('loadBest reads back a stored best', () => {
  expect(bestFile.loadBest(holding('{"score":1500,"lines":17}'))).toEqual({ score: 1500, lines: 17 });
  expect(bestFile.loadBest(holding('{"lines":3,"score":120}'))).toEqual({ score: 120, lines: 3 });
}, { hint: 'storage.getItem(BEST_KEY) gives the stored text. JSON.parse turns it back into an object. Return { score, lines } from it.' });

test('loadBest gives the default when nothing is stored', () => {
  expect(bestFile.loadBest(fakeStorage())).toEqual(NONE);
}, { hint: 'getItem returns null for a key that was never set, and JSON.parse(null) is null: no error. Your check of the shape has to turn null into { score: 0, lines: 0 }.' });

test('loadBest reads from the key in BEST_KEY', () => {
  const storage = fakeStorage({ best: '{"score":999,"lines":9}', score: '999' });
  expect(bestFile.loadBest(storage)).toEqual(NONE);
  storage.items.set(BEST_KEY, '{"score":40,"lines":2}');
  expect(bestFile.loadBest(storage)).toEqual({ score: 40, lines: 2 });
}, { hint: 'Use the constant BEST_KEY from src/config.js as the key, not a name of your own.' });

test('loadBest survives text that is not JSON', () => {
  for (const text of ['this is not JSON {', '', '{"score":', 'undefined', '{score: 10, lines: 1}']) {
    expect(bestFile.loadBest(holding(text))).toEqual(NONE);
  }
}, { hint: 'JSON.parse throws on bad text. Put it inside try { … } catch { … }, and let every failure end at return { score: 0, lines: 0 }.' });

test('loadBest does not believe JSON of the wrong shape', () => {
  for (const text of ['1500', '"1500"', 'null', 'true', '[1500, 17]', '{}', '{"score":1500}', '{"lines":17}', '{"best":{"score":1,"lines":1}}']) {
    expect(bestFile.loadBest(holding(text))).toEqual(NONE);
  }
}, { hint: 'After parsing, check what you got: not null, an object, with a score and lines that are both whole numbers. typeof null is \'object\', so test for null by name.' });

test('loadBest does not believe numbers that make no sense', () => {
  const bad = ['{"score":-5,"lines":3}', '{"score":100,"lines":-1}', '{"score":"lots","lines":3}', '{"score":100,"lines":"3"}', '{"score":10.5,"lines":3}', '{"score":null,"lines":3}', '{"score":1e999,"lines":3}'];
  for (const text of bad) expect(bestFile.loadBest(holding(text))).toEqual(NONE);
  expect(bestFile.loadBest(holding('{"score":0,"lines":0}'))).toEqual(NONE);
}, { hint: 'Both fields must pass Number.isInteger and be zero or more. A string that looks like a number is still a string.' });

test('loadBest returns only the two fields', () => {
  const best = bestFile.loadBest(holding('{"score":300,"lines":4,"cheat":true,"level":9}'));
  expect(best).toEqual({ score: 300, lines: 4 });
  expect(Object.keys(best).sort()).toEqual(['lines', 'score']);
}, { hint: 'Build the record yourself: { score: data.score, lines: data.lines }. Returning the parsed object passes along whatever else was in it.' });

test('loadBest survives a storage that throws', () => {
  expect(bestFile.loadBest(brokenStorage())).toEqual(NONE);
}, { hint: 'storage.getItem can throw too. Have the call to it inside the try, with the parse.' });

test('the default is a new object every time', () => {
  const first = bestFile.loadBest(fakeStorage());
  first.score = 12345;
  expect(bestFile.loadBest(fakeStorage())).toEqual(NONE);
}, { hint: 'Return a fresh { score: 0, lines: 0 } each time. One shared object, kept in a constant, would be changed for everyone by whoever changes it first.' });

test('loadBest only reads', () => {
  const storage = holding('{"score":300,"lines":4}');
  bestFile.loadBest(storage);
  expect(storage.calls.setItem).toBe(0);
  expect(storage.items.get(BEST_KEY)).toBe('{"score":300,"lines":4}');
}, { hint: 'Loading never writes, not even to tidy up bad data.' });

// ---------- saveBest ----------

test('saveBest stores the record as JSON under BEST_KEY, and returns true', () => {
  const storage = fakeStorage();
  expect(bestFile.saveBest(storage, { score: 2400, lines: 31 })).toBe(true);
  expect(typeof storage.items.get(BEST_KEY)).toBe('string');
  expect(JSON.parse(storage.items.get(BEST_KEY))).toEqual({ score: 2400, lines: 31 });
}, { hint: 'storage.setItem(BEST_KEY, JSON.stringify({ score: best.score, lines: best.lines })), then return true.' });

test('saveBest stores only the score and the lines', () => {
  const storage = fakeStorage();
  bestFile.saveBest(storage, { score: 50, lines: 1, grid: [[null]], piece: { type: 'T' } });
  expect(JSON.parse(storage.items.get(BEST_KEY))).toEqual({ score: 50, lines: 1 });
}, { hint: 'Build the object you stringify from the two fields. Handing over the whole thing you were given would store a game\'s grid as well.' });

test('what saveBest stores, loadBest reads back', () => {
  const storage = fakeStorage();
  bestFile.saveBest(storage, { score: 777, lines: 12 });
  expect(bestFile.loadBest(storage)).toEqual({ score: 777, lines: 12 });
}, { hint: 'stringify on the way in, parse on the way out, with the same key both times.' });

test('saveBest returns false, and does not throw, when the storage refuses', () => {
  expect(bestFile.saveBest(brokenStorage(), { score: 10, lines: 1 })).toBe(false);
}, { hint: 'Put setItem inside try, return true after it, and return false from the catch.' });

// ---------- recordResult ----------

test('a game that beats the best is saved, and reported as new', () => {
  const storage = holding('{"score":900,"lines":11}');
  const result = bestFile.recordResult(storage, { score: 1500, lines: 17 });
  expect(result).toEqual({ best: { score: 1500, lines: 17 }, isNew: true });
  expect(JSON.parse(storage.items.get(BEST_KEY))).toEqual({ score: 1500, lines: 17 });
}, { hint: 'Load the best. If game.score is higher than its score: save { score: game.score, lines: game.lines } and return { best: thatRecord, isNew: true }.' });

test('a game that does not beat the best changes nothing', () => {
  const storage = holding('{"score":900,"lines":11}');
  const result = bestFile.recordResult(storage, { score: 600, lines: 40 });
  expect(result).toEqual({ best: { score: 900, lines: 11 }, isNew: false });
  expect(storage.calls.setItem).toBe(0);
  expect(storage.items.get(BEST_KEY)).toBe('{"score":900,"lines":11}');
}, { hint: 'When the game was not better, return the stored best with isNew: false, and do not call saveBest. The comparison is on the score alone.' });

test('equalling the best is not beating it', () => {
  const storage = holding('{"score":900,"lines":11}');
  const result = bestFile.recordResult(storage, { score: 900, lines: 20 });
  expect(result).toEqual({ best: { score: 900, lines: 11 }, isNew: false });
  expect(storage.calls.setItem).toBe(0);
}, { hint: 'The game has to score strictly more: compare with >, not >=.' });

test('the first game with any points sets the best', () => {
  const storage = fakeStorage();
  expect(bestFile.recordResult(storage, { score: 120, lines: 1 })).toEqual({ best: { score: 120, lines: 1 }, isNew: true });
  expect(bestFile.loadBest(storage)).toEqual({ score: 120, lines: 1 });
}, { hint: 'With nothing stored, the best so far is { score: 0, lines: 0 }, and any score above 0 beats it.' });

test('a game with no points is not a new best', () => {
  const storage = fakeStorage();
  expect(bestFile.recordResult(storage, { score: 0, lines: 0 })).toEqual({ best: NONE, isNew: false });
  expect(storage.calls.setItem).toBe(0);
}, { hint: '0 is not higher than 0.' });

test('recordResult takes only the score and the lines from the game', () => {
  const storage = fakeStorage();
  const game = { score: 300, lines: 4, level: 1, grid: [[null]], over: true };
  const result = bestFile.recordResult(storage, game);
  expect(result.best).toEqual({ score: 300, lines: 4 });
  expect(result.best).not.toBe(game);
  expect(JSON.parse(storage.items.get(BEST_KEY))).toEqual({ score: 300, lines: 4 });
  expect(game).toEqual({ score: 300, lines: 4, level: 1, grid: [[null]], over: true });
}, { hint: 'The record is a new object with two fields. The game is only read.' });

test('garbage in the storage is replaced by the next real game', () => {
  const storage = holding('this is not JSON {');
  const result = bestFile.recordResult(storage, { score: 80, lines: 1 });
  expect(result).toEqual({ best: { score: 80, lines: 1 }, isNew: true });
  expect(bestFile.loadBest(storage)).toEqual({ score: 80, lines: 1 });
}, { hint: 'recordResult uses loadBest, which treats anything it cannot trust as no best yet.' });

test('a new best is still a new best when the storage refuses to save it', () => {
  const storage = readOnlyStorage('{"score":900,"lines":11}');
  const result = bestFile.recordResult(storage, { score: 1500, lines: 17 });
  expect(result).toEqual({ best: { score: 1500, lines: 17 }, isNew: true });
  expect(storage.calls.setItem).toBe(1);
}, { hint: 'Do not make isNew depend on what saveBest returned. The player beat their best either way.' });

test('recordResult survives a storage that throws on everything', () => {
  expect(bestFile.recordResult(brokenStorage(), { score: 500, lines: 6 })).toEqual({ best: { score: 500, lines: 6 }, isNew: true });
  expect(bestFile.recordResult(brokenStorage(), { score: 0, lines: 0 })).toEqual({ best: NONE, isNew: false });
}, { hint: 'If loadBest and saveBest both never throw, recordResult does not either.' });

test('a weaker game keeps the session best after the browser refuses a save', () => {
  const storage = readOnlyStorage('{"score":900,"lines":11}');
  const session = createScoreStorage(() => storage);
  const high = { score: 1500, lines: 17 };
  expect(bestFile.recordResult(session, high)).toEqual({ best: high, isNew: true });
  expect(bestFile.recordResult(session, { score: 1000, lines: 20 })).toEqual({ best: high, isNew: false });
  expect(storage.calls.setItem).toBe(1);
}, { hint: 'Load through the storage object each game. The preview can remember a refused write until the page closes.' });

test('several games in a row keep the highest', () => {
  const storage = fakeStorage();
  const news = [400, 250, 400, 900, 100, 901].map((score, i) => bestFile.recordResult(storage, { score, lines: i }).isNew);
  expect(news).toEqual([true, false, false, true, false, true]);
  expect(bestFile.loadBest(storage)).toEqual({ score: 901, lines: 5 });
  expect(storage.calls.setItem).toBe(3);
}, { hint: 'Each call loads the best afresh, so it always compares with what is really stored.' });

test('best.js never reaches for the real localStorage', () => {
  const real = Object.getOwnPropertyDescriptor(globalThis, 'localStorage');
  Object.defineProperty(globalThis, 'localStorage', {
    configurable: true,
    get() {
      throw new Error('localStorage was used directly. Use the storage you were given.');
    },
  });
  try {
    const storage = fakeStorage();
    bestFile.recordResult(storage, { score: 10, lines: 1 });
    expect(bestFile.loadBest(storage)).toEqual({ score: 10, lines: 1 });
    expect(bestFile.saveBest(storage, { score: 20, lines: 2 })).toBe(true);
  } finally {
    if (real) Object.defineProperty(globalThis, 'localStorage', real);
    else delete globalThis.localStorage;
  }
}, { hint: 'Every read and write goes through the storage parameter. The word localStorage should not appear in src/best.js.' });
