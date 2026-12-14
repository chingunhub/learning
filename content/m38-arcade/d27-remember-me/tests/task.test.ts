import { expect } from 'expect';
import * as subject from '../src/preferences.js';

const profile = subject.fresh(true);
const v1 = (settings) => ({ version: 1, settings });
test('Keep valid fields without importing unknown settings', () => {
  const data = {
    skin: 'film',
    scene: 'missing',
    guide: 'cells',
    sound: false,
    still: 'false',
    theme: 'lime',
    board: 'ink',
    garbage: 'bolts',
    last: 'duel',
  };
  const p = subject.recover(v1(data), true);
  expect(p).toEqual({
    ...profile,
    skin: 'film',
    guide: 'cells',
    sound: false,
    board: 'ink',
    garbage: 'bolts',
    last: 'duel',
  });
});
test('Only known save versions and real booleans qualify', () => {
  for (const data of [
    null,
    {},
    'v1',
    { version: '1', settings: { sound: false } },
    v1(null),
    v1('hi'),
    v1({ sound: 'false', still: 1, skin: 'neon' }),
  ])
    expect(subject.recover(data, true)).toEqual(profile);
  expect(subject.recover(v1({ still: false, scene: 'auto' }), true).still).toBe(false);
});
test('A coherent key swap survives without sharing objects or extra actions', () => {
  const keys = { ...profile.layout, drop: 'c', hold: ' ' };
  const data = v1({ layout: { ...keys, secret: 'y' } });
  const a = subject.recover(data, true);
  expect(a.layout).toEqual(keys);
  data.settings.layout.drop = 'm';
  expect(a.layout.drop).toBe('c');
});
test('Duplicate, missing or reserved keys reject the whole layout', () => {
  for (const bad of ['p', 'z', undefined]) {
    const saved = { ...profile.layout, left: 'q', right: bad };
    const a = subject.recover(v1({ layout: saved, sound: false }), true);
    expect(a).toEqual({ ...profile, sound: false });
  }
});
test('A profile can round trip through one named slot', () => {
  const raw = new Map([['other', 'untouched']]);
  const store = () => ({ getItem: (k) => raw.get(k) ?? null, setItem: (k, v) => raw.set(k, v) });
  expect(subject.read(store, 'new', false)).toEqual(subject.fresh(false));
  const settings = { ...profile, last: 'survival', scene: 'canvas', skin: 'film', sound: false };
  expect(subject.write(store, 'main', settings)).toBe(true);
  expect(JSON.parse(raw.get('main')!)).toEqual(v1(settings));
  expect(subject.read(store, 'main', false)).toEqual(settings);
  expect(raw.get('other')).toBe('untouched');
});
test('Corruption and blocked access cannot prevent a game', () => {
  const denied = () => {
    throw Error('blocked');
  };
  expect(subject.read(denied, 'default', true)).toEqual(profile);
  expect(subject.read(() => ({ getItem: () => '{' }), 'x', true)).toEqual(profile);
  expect(subject.write(denied, 'main', profile)).toBe(false);
  expect(subject.write(() => ({ setItem: denied }), 'main', profile)).toBe(false);
});
