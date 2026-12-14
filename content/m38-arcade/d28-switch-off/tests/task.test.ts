import { expect } from 'expect';
import * as subject from '../src/lifetime.js';

function clock() {
  let index = 0;
  const jobs = new Map<number, Function>();
  return {
    jobs,
    requestAnimationFrame(fn) {
      jobs.set(index, fn);
      return index++;
    },
    cancelAnimationFrame(id) {
      jobs.delete(id);
    },
    pulse(time) {
      const due = Array.from(jobs);
      for (const [id, fn] of due) {
        jobs.delete(id);
        fn(time);
      }
    },
  };
}
test('The newest resource leaves first and late arrivals leave immediately', () => {
  const log: string[] = [];
  const a = subject.lifetime(clock()),
    b = subject.lifetime(clock());
  a.own(() => log.push('board'));
  b.own(() => log.push('other'));
  a.own(() => {
    log.push('pool');
    a.end();
  });
  expect(a.end()).toEqual([]);
  expect(a.end()).toEqual([]);
  a.own(() => log.push('late'));
  expect(log).toEqual(['pool', 'board', 'late']);
  b.end();
  expect(log.at(-1)).toBe('other');
});
test('An error in the middle cannot strand the first cleanup', () => {
  const a = subject.lifetime(clock());
  const log: number[] = [];
  const error = new Error('speaker');
  a.own(() => log.push(1));
  a.own(() => {
    throw error;
  });
  a.own(() => log.push(3));
  expect(a.end()).toEqual([error]);
  expect(log).toEqual([3, 1]);
  expect(a.end()).toEqual([]);
});
test('Dispose the exact event type and function. Stay closed', () => {
  const a = subject.lifetime(clock());
  const events: unknown[] = [];
  const target = {
    addEventListener: (...args) => events.push(['on', ...args]),
    removeEventListener: (...args) => events.push(['off', ...args]),
  };
  const fn = () => true;
  a.listen(target, 'keyup', fn);
  a.end();
  a.end();
  a.listen(target, 'keyup', fn);
  expect(events).toEqual([
    ['on', 'keyup', fn],
    ['off', 'keyup', fn],
  ]);
});
test('Each draw receives its clock time. Close both loops at their current tickets', () => {
  const c = clock(),
    a = subject.lifetime(c),
    log: number[] = [];
  a.frame((t) => log.push(t));
  a.frame((t) => log.push(-t));
  c.pulse(10);
  c.pulse(13);
  expect(log).toEqual([10, -10, 13, -13]);
  expect(c.jobs.size).toBe(2);
  const pending = Array.from(c.jobs.values());
  a.end();
  expect(c.jobs.size).toBe(0);
  pending.forEach((fn) => fn(20));
  a.frame(() => log.push(0));
  expect(c.jobs.size).toBe(0);
  expect(log).toHaveLength(4);
});
test('Ticket zero is valid. Ending inside draw cannot schedule another frame', () => {
  const c = clock();
  const first = subject.lifetime(c);
  first.frame(() => {});
  first.end();
  expect(c.jobs.size).toBe(0);
  const room = subject.lifetime(c);
  let frames = 0;
  room.frame(() => {
    frames++;
    room.end();
  });
  c.pulse(5);
  expect(frames).toBe(1);
  expect(c.jobs.size).toBe(0);
});
