import { expect } from 'expect';
import * as subject from '../src/router.js';

function play() {
  const log: string[] = [];
  const visits: { id: string; button: Function }[] = [];
  let n = 0;
  const make = () => {
    const i = ++n;
    return {
      i,
      end() {
        log.push('-' + i);
      },
    };
  };
  const mount = (id) => (life, button) => {
    visits.push({ id, button });
    log.push(id + life.i);
  };
  const games = { dig: mount('dig'), royale: mount('royale'), empty: null };
  const stop = subject.arcade(make, mount('menu'), games);
  const tap = (...args) => visits.at(-1)?.button(...args);
  return { log, visits, stop, tap };
}
test('Mount the menu immediately, ignore missing and inherited games', () => {
  const { tap, log } = play();
  expect(log).toEqual(['menu1']);
  for (const id of ['bad', 'empty', 'toString', 'constructor', '__proto__']) tap(id);
  expect(log).toEqual(['menu1']);
});
test('End a room before drawing the next. Each visit gets a new scene', () => {
  const { tap, log } = play();
  tap('royale');
  tap();
  tap('dig');
  tap();
  expect(log).toEqual(['menu1', '-1', 'royale2', '-2', 'menu3', '-3', 'dig4', '-4', 'menu5']);
});
test('An old callback has no effect on a new visit with the same ID', () => {
  const { tap, log, visits } = play();
  tap('dig');
  tap();
  tap('dig');
  visits[1].button();
  visits[0].button('royale');
  expect(log).toEqual(['menu1', '-1', 'dig2', '-2', 'menu3', '-3', 'dig4']);
});
test('Stopping is final, even if an old exit fires during cleanup', () => {
  let leave;
  const log: string[] = [];
  const make = () => ({
    end() {
      log.push('end');
      const f = leave;
      leave = null;
      f?.();
    },
  });
  let go;
  const stop = subject.arcade(
    make,
    (_, p) => {
      go = p;
      log.push('home');
    },
    {
      duel: (_, e) => {
        leave = e;
        log.push('duel');
      },
    },
  );
  go('duel');
  const stale = leave;
  stop();
  stop();
  go('duel');
  stale();
  expect(log).toEqual(['home', 'end', 'duel', 'end']);
});
test('Even a screen that fails to mount lets go of its resources', () => {
  const log: number[] = [];
  let n = 0;
  const make = () => {
    const i = ++n;
    return { end: () => log.push(i) };
  };
  const failure = new Error('canvas');
  let go;
  const stop = subject.arcade(make, (_, g) => (go = g), {
    bad: () => {
      throw failure;
    },
  });
  expect(() => go('bad')).toThrow(failure);
  stop();
  expect(log).toEqual([1, 2]);
});
