// Runs inside a disposable worker, in an opaque frame with no network access.
// This recorder is also exercised directly by the curriculum checker.
// Record data, never image URLs or DOM nodes. This is intentionally just
// the rectangle API from the opening chapters. Live previews use a real DOM.
function practiceCanvas() {
  const commands = [];
  let w = 300,
    h = 150;
  let used = false;
  const stack = [];
  const state = { fillStyle: '#000000', globalAlpha: 1 };
  let parser;
  function push(command) {
    if (commands.length >= 512)
      throw new RangeError('Trace records up to 512 drawing calls. Try a smaller example.');
    commands.push(command);
  }
  function resize(axis, value) {
    const n = Math.trunc(Number(value));
    if (!Number.isFinite(n) || n < 1 || n > 640)
      throw new RangeError('Use canvas sizes from 1 to 640 in Trace.');
    if (axis === 'width') w = n;
    else h = n;
    stack.length = 0;
    state.fillStyle = '#000000';
    state.globalAlpha = 1;
    push({ kind: 'size', w, h });
  }
  function rect(kind, args) {
    if (args.length < 4) throw new TypeError(kind + ' expects x, y, width and height.');
    const [x, y, w, h] = args.slice(0, 4).map(Number);
    if (![x, y, w, h].every(Number.isFinite)) return;
    push({
      kind,
      x,
      y,
      w,
      h,
      ink: kind === 'fillRect' ? state.fillStyle : '',
      alpha: kind === 'fillRect' ? state.globalAlpha : 1,
    });
  }
  const canvas = {
    get width() {
      return w;
    },
    set width(n) {
      resize('width', n);
    },
    get height() {
      return h;
    },
    set height(n) {
      resize('height', n);
    },
    getContext(kind) {
      if (kind !== '2d')
        throw new Error(
          'Trace only supports the 2D rectangle examples. Use the live preview for full canvas drawing.',
        );
      return ctx;
    },
  };
  const ctx = {
    canvas,
    get fillStyle() {
      return state.fillStyle;
    },
    set fillStyle(value) {
      if (typeof value !== 'string' || value.length > 100) return;
      // Let the browser normalise colours where available. The checked-in
      // examples can also run under Node with explicit hexadecimal colours.
      if (parser === undefined) {
        try {
          parser = typeof OffscreenCanvas === 'function' ? new OffscreenCanvas(1, 1).getContext('2d') : null;
        } catch {
          parser = null;
        }
      }
      if (!parser) {
        state.fillStyle = value;
        return;
      }
      parser.fillStyle = state.fillStyle;
      parser.fillStyle = value;
      state.fillStyle = parser.fillStyle;
    },
    get globalAlpha() {
      return state.globalAlpha;
    },
    set globalAlpha(n) {
      const a = Number(n);
      if (a >= 0 && a <= 1) state.globalAlpha = a;
    },
    save() {
      if (stack.length >= 512) throw new RangeError('Too many saved drawing states.');
      stack.push({ ...state });
    },
    restore() {
      if (stack.length) Object.assign(state, stack.pop());
    },
    fillRect(...args) {
      rect('fillRect', args);
    },
    clearRect(...args) {
      rect('clearRect', args);
    },
  };
  const doc = {
    querySelector(name) {
      if (name !== 'canvas')
        throw new Error(
          'The practice canvas is the only element in Trace. Use the live preview for other page elements.',
        );
      used = true;
      return canvas;
    },
  };
  return {
    doc,
    canvas,
    ctx,
    state,
    commands,
    get size() {
      return w + ' × ' + h;
    },
    get used() {
      return used;
    },
  };
}
async function recordExample(points, run) {
  const surface = practiceCanvas();
  const ids = new WeakMap();
  const steps = [];
  const calls = [];
  const output = [];
  const checks = { total: 0, failed: 0 };
  let near = -1;
  let count = 0;
  let started = false;
  let serial = 0;
  let bytes = 0;
  let error;
  let last;
  const clip = (s, n = 170) => (s.length > n ? s.slice(0, n - 1) + '…' : s);
  const limit = (type) => ({ type });
  function snapshot(value, fuel, stack = new Set()) {
    if (--fuel.left < 0) return limit('…');
    if (value == null) return value === null ? null : limit('undefined');
    switch (typeof value) {
      case 'number':
        return Number.isFinite(value) ? value : limit(String(value));
      case 'boolean':
        return value;
      case 'string':
        return clip(value);
      case 'bigint':
        return limit(clip(value.toString()) + 'n');
      case 'symbol':
        return limit(clip(String(value)));
      case 'function':
        return limit('ƒ ' + clip(value.name || 'anonymous'));
    }
    if (value === surface.canvas) return limit('Canvas ' + surface.size);
    if (value === surface.ctx)
      return limit(
        '2D · ' +
          surface.state.fillStyle +
          (surface.state.globalAlpha === 1 ? '' : ' · α ' + surface.state.globalAlpha),
      );
    if (!ids.has(value)) ids.set(value, ++serial);
    const id = ids.get(value);
    if (stack.has(value)) return { id, type: 'Circular' };
    const array = Array.isArray(value) || ArrayBuffer.isView(value);
    const map = value instanceof Map;
    const set = value instanceof Set;
    const type = array
      ? 'Array'
      : set
        ? 'Set'
        : map
          ? 'Map'
          : value instanceof Error
            ? clip(value.message)
            : 'Object';
    if (stack.size >= 4) return { type, id };
    stack.add(value);
    const entries = [];
    let size = 0;
    try {
      const get = (v) => snapshot(v, fuel, stack);
      // Never invoke a getter to populate a watch. A read can change the game.
      const read = (k) => {
        const d = Object.getOwnPropertyDescriptor(value, k);
        return !d ? limit('empty') : 'value' in d ? get(d.value) : limit('accessor');
      };
      if (array) {
        size = typeof value.length === 'number' ? value.length : 0;
        for (let i = 0; i < Math.min(30, size) && fuel.left > 0; i++) entries.push([String(i), read(i)]);
      } else if (map || set) {
        size = value.size;
        for (const pair of value) {
          if (entries.length >= 18 || fuel.left <= 0) break;
          const key = map ? pair[0] : entries.length;
          entries.push([typeof key === 'object' ? 'key' : clip(String(key), 42), get(map ? pair[1] : pair)]);
        }
      } else {
        const keys = Object.keys(value);
        size = keys.length;
        for (const k of keys.slice(0, 22)) {
          if (fuel.left <= 0) break;
          entries.push([clip(k, 50), read(k)]);
        }
      }
      return { id, type, size, entries };
    } finally {
      stack.delete(value);
    }
  }
  function print(v) {
    if (v === null || typeof v !== 'object') return String(v);
    const data = snapshot(v, { left: 45 });
    function show(x) {
      if (!x || typeof x !== 'object') return JSON.stringify(x);
      if (!x.entries) return x.type;
      const items = x.entries.map(([k, y]) => (x.type === 'Array' ? '' : k + ': ') + show(y));
      if (x.size > x.entries.length) items.push('…');
      return (x.type === 'Array' ? '[' : '{') + items.join(', ') + (x.type === 'Array' ? ']' : '}');
    }
    return show(data);
  }
  function log(...values) {
    if (output.length >= 32) return;
    try {
      output.push(clip(values.slice(0, 10).map(print).join(' '), 480));
    } catch {
      output.push('Could not display this value.');
    }
  }
  // console.assert reports a failure and continues. Keep independent
  // counts even if a long loop exhausts the log or recording budget.
  function assert(condition, ...values) {
    checks.total++;
    if (condition) return;
    checks.failed++;
    if (!checks.first) {
      let message = '';
      try {
        message = clip(values.slice(0, 6).map(print).join(' '), 240);
      } catch {
        /* A message should never stop later checks. */
      }
      checks.first = { turn: count + 1, message };
    }
    log('Assertion failed', ...values);
  }
  function here(n) {
    near = n;
    if (!started && points[n].file === 'example.js') started = true;
  }
  function tap(point, value, locals, call) {
    here(point);
    if (!started) return value;
    count++;
    const p = points[point];
    // Allow longer arithmetic loops while keeping the same byte budget for
    // boards, nested objects and other large captures.
    const full = steps.length >= 1100 || bytes >= 2400000;
    if (
      full &&
      (p.file !== 'example.js' || p.scope !== 'Example' || !['set', 'step'].includes(p.kind) || count > 30000)
    )
      return value;
    try {
      const fuel = { left: 480 };
      const values = locals().map((read, index, all) => {
        // Reserve a little space for each later binding. In a search loop
        // a big queue must not crowd the current node out of the debugger.
        const left = Math.max(1, fuel.left - 16 * (all.length - index - 1));
        const part = { left };
        try {
          return snapshot(read(), part);
        } catch {
          return limit('unavailable');
        } finally {
          fuel.left -= left - Math.max(0, part.left);
        }
      });
      if (['test', 'throw', 'return', 'resume'].includes(p.kind)) {
        values.push(snapshot(value, { left: 320 }));
      }
      const step = { point, values, turn: count, output: output.length };
      if (call !== undefined) step.call = call;
      if (surface.used) step.drawn = surface.commands.length;
      if (full) last = step;
      else {
        bytes += JSON.stringify(step).length;
        steps.push(step);
      }
    } catch {
      /* An unreadable value must not interrupt the learner's code. */
    }
    return value;
  }
  tap.enter = (point, mode) => {
    if (!started || steps.length >= 1100 || bytes >= 2400000) return;
    return calls.push({ point, mode, first: count + 1 }) - 1;
  };
  tap.leave = (id) => {
    if (id !== undefined && calls[id]) calls[id].last = count;
  };
  try {
    await run(
      here,
      tap,
      { log, info: log, warn: log, error: log, debug: log, table: log, assert },
      surface.doc,
    );
  } catch (e) {
    try {
      error = clip(String(e), 480);
    } catch {
      error = 'The example threw a value.';
    }
  }
  if (last) steps.push(last);
  return {
    steps,
    count,
    output,
    error,
    near,
    paint: surface.used ? surface.commands : undefined,
    calls,
    checks: checks.total ? checks : undefined,
  };
}
