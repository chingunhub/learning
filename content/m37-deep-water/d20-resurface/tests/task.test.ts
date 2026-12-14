import { expect } from 'expect';
import * as subject from '../src/tide.js';
function rig(device: object | null = {}, failures: number[] = []) {
  const log: unknown[] = [];
  const listeners = new Map<string, Set<Function>>();
  const canvas = {
    getContext(kind: string, options: unknown) {
      log.push([kind, options]);
      return device;
    },
    addEventListener(name: string, fn: Function) {
      if (!listeners.has(name)) listeners.set(name, new Set());
      listeners.get(name)!.add(fn);
    },
    removeEventListener(name: string, fn: Function) {
      listeners.get(name)?.delete(fn);
    },
  };
  let count = 0;
  const sea = subject.tide(canvas, (gl: unknown) => {
    if (!gl || gl !== device) throw Error('Need a working context');
    const id = ++count;
    log.push(['make', id]);
    if (failures.includes(id)) throw Error('Texture allocation failed');
    return {
      draw(...args: unknown[]) {
        log.push([id, ...args]);
      },
      dispose() {
        log.push(['close', id]);
      },
    };
  });
  const send = (name: string) => {
    for (const fn of listeners.get('webglcontext' + name) ?? []) {
      fn({
        preventDefault() {
          log.push('asked');
        },
      });
    }
  };
  const listening = () => [...listeners.values()].reduce((sum, s) => sum + s.size, 0);
  return { sea, send, log, listening };
}

test(
  'open a single opaque context and forward every frame',
  () => {
    const { sea, log } = rig();
    expect(log[0]).toEqual([
      'webgl2',
      expect.objectContaining({ alpha: false, depth: false, antialias: false }),
    ]);
    expect(sea.draw(123, 0.3, false)).toBe(true);
    expect(sea.draw(234, 0.8, true)).toBe(true);
    expect(log.slice(1)).toEqual([
      ['make', 1],
      [1, 123, 0.3, false],
      [1, 234, 0.8, true],
    ]);
  },
  {
    hint: "Build once. A successful draw can return true even though the underlying scene's draw returns nothing.",
  },
);

test(
  'a missing device or a failed construction falls back without retrying',
  () => {
    for (const setup of [rig(null), rig({}, [1])]) {
      const calls = setup.log.length;
      for (let i = 0; i < 3; i++) expect(setup.sea.draw(i, 0, false)).toBe(false);
      setup.sea.dispose();
      expect(setup.log).toHaveLength(calls);
    }
  },
  {
    hint: 'Guard the initial context and catch errors from create. The caller can always use a controller.',
  },
);

test(
  'forget invalid handles and draw with a fresh set after restoration',
  () => {
    const { sea, send, log } = rig();
    send('lost');
    expect(sea.draw(380, 0.2, true)).toBe(false);
    expect(log.slice(1)).toEqual([['make', 1], 'asked']);
    send('restored');
    send('restored');
    expect(sea.draw(420, 0.1, false)).toBe(true);
    send('lost');
    send('restored');
    expect(sea.draw(900, 0.7, true)).toBe(true);
    expect(log.slice(3)).toEqual([
      ['make', 2],
      [2, 420, 0.1, false],
      'asked',
      ['make', 3],
      [3, 900, 0.7, true],
    ]);
  },
  {
    hint: 'Check the exact event names on the canvas. A restored scene needs new resources, even though gl itself stays the same.',
  },
);

test(
  'a failed rebuild can recover on the next loss and restoration',
  () => {
    const { sea, send, log } = rig({}, [2]);
    send('lost');
    send('restored');
    expect(sea.draw(99, 1, true)).toBe(false);
    send('lost');
    send('restored');
    expect(sea.draw(150, 1, false)).toBe(true);
    expect(log.at(-1)).toEqual([3, 150, 1, false]);
  },
  { hint: 'Restoration needs the same error handling as the first build.' },
);

test(
  'close once, unsubscribe and never revive',
  () => {
    for (const lost of [true, false]) {
      const { sea, send, log, listening } = rig();
      if (lost) send('lost');
      sea.dispose();
      sea.dispose();
      expect(listening()).toBe(0);
      send('lost');
      send('restored');
      expect(sea.draw(210, 0, true)).toBe(false);
      expect(log.slice(1)).toEqual([['make', 1], lost ? 'asked' : ['close', 1]]);
    }
  },
  {
    hint: 'Remember the same listener functions for removal. Forget invalid handles on loss and release live ones on shutdown.',
  },
);
