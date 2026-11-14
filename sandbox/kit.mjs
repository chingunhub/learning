// Helpers for hidden tests. Imported by tests as '@blockfall/kit'.
//
// The grader runs in Node, which has no canvas. Drawing code is graded against a fake 2D context
// that records what was drawn and can answer one question: "what colour is at this point?".
// That checks the picture rather than the exact calls, so a learner may draw it their own way.

const norm = (style) => (typeof style === 'string' ? style.trim().toLowerCase() : style);

function inPolygon(points, x, y) {
  let inside = false;
  for (let i = 0, j = points.length - 1; i < points.length; j = i++) {
    const [xi, yi] = points[i];
    const [xj, yj] = points[j];
    if (yi > y !== yj > y && x < ((xj - xi) * (y - yi)) / (yj - yi) + xi) inside = !inside;
  }
  return inside;
}

function distanceToSegment([x1, y1], [x2, y2], x, y) {
  const dx = x2 - x1;
  const dy = y2 - y1;
  const len = dx * dx + dy * dy;
  const t = len === 0 ? 0 : Math.max(0, Math.min(1, ((x - x1) * dx + (y - y1) * dy) / len));
  return Math.hypot(x - (x1 + t * dx), y - (y1 + t * dy));
}

const inRect = (r, x, y) => x >= r.x && x < r.x + r.w && y >= r.y && y < r.y + r.h;

function covers(op, x, y) {
  switch (op.kind) {
    case 'rect':
    case 'clear':
      return inRect(op, x, y);
    case 'fillPath':
      return (
        op.subpaths.some((s) => s.points.length > 2 && inPolygon(s.points, x, y)) ||
        op.circles.some((c) => Math.hypot(x - c.x, y - c.y) <= c.r)
      );
    case 'strokePath': {
      const half = op.lineWidth / 2;
      for (const s of op.subpaths) {
        const pts = s.closed && s.points.length > 1 ? [...s.points, s.points[0]] : s.points;
        for (let i = 1; i < pts.length; i++) if (distanceToSegment(pts[i - 1], pts[i], x, y) <= half) return true;
      }
      return op.circles.some((c) => Math.abs(Math.hypot(x - c.x, y - c.y) - c.r) <= half);
    }
  }
  return false;
}

/**
 * A stand-in for canvas.getContext('2d').
 *
 *   ctx.calls           every method call, in order: { name, args }
 *   ctx.colorAt(x, y)   the colour last drawn at that point, or null if nothing was drawn there
 *   ctx.alphaAt(x, y)   the globalAlpha that last fill was drawn with (1 is solid), or null
 *   ctx.count(name)     how many times a method was called
 *   ctx.texts           fillText/strokeText calls: { text, x, y, color } (fillText also has alpha, font, align)
 *
 * translate, scale, save and restore are followed. rotate is recorded but not applied.
 */
export function fakeContext(width = 300, height = 600) {
  const calls = [];
  const ops = [];
  const texts = [];
  const initial = () => ({
    fillStyle: '#000000',
    strokeStyle: '#000000',
    lineWidth: 1,
    globalAlpha: 1,
    font: '10px sans-serif',
    textAlign: 'start',
    textBaseline: 'alphabetic',
    lineCap: 'butt',
    lineJoin: 'miter',
    shadowBlur: 0,
    shadowColor: 'rgba(0, 0, 0, 0)',
    tx: 0,
    ty: 0,
    sx: 1,
    sy: 1,
  });
  let state = initial();
  const stack = [];
  let subpaths = [];
  let circles = [];

  const px = (x) => x * state.sx + state.tx;
  const py = (y) => y * state.sy + state.ty;
  const rectOf = (x, y, w, h) => {
    const x1 = px(x);
    const y1 = py(y);
    const x2 = px(x + w);
    const y2 = py(y + h);
    return { x: Math.min(x1, x2), y: Math.min(y1, y2), w: Math.abs(x2 - x1), h: Math.abs(y2 - y1) };
  };
  const corners = (r) => [
    [r.x, r.y],
    [r.x + r.w, r.y],
    [r.x + r.w, r.y + r.h],
    [r.x, r.y + r.h],
  ];
  const current = () => {
    if (!subpaths.length) subpaths.push({ points: [], closed: false });
    return subpaths[subpaths.length - 1];
  };

  const methods = {
    save() {
      stack.push({ ...state });
    },
    restore() {
      if (stack.length) state = stack.pop();
    },
    translate(x, y) {
      state.tx += x * state.sx;
      state.ty += y * state.sy;
    },
    scale(x, y) {
      state.sx *= x;
      state.sy *= y;
    },
    setTransform(a = 1, _b = 0, _c = 0, d = 1, e = 0, f = 0) {
      Object.assign(state, { sx: a, sy: d, tx: e, ty: f });
    },
    resetTransform() {
      Object.assign(state, { sx: 1, sy: 1, tx: 0, ty: 0 });
    },
    fillRect(x, y, w, h) {
      ops.push({ kind: 'rect', ...rectOf(x, y, w, h), color: norm(state.fillStyle), alpha: state.globalAlpha });
    },
    clearRect(x, y, w, h) {
      ops.push({ kind: 'clear', ...rectOf(x, y, w, h) });
    },
    strokeRect(x, y, w, h) {
      ops.push({
        kind: 'strokePath',
        subpaths: [{ points: corners(rectOf(x, y, w, h)), closed: true }],
        circles: [],
        lineWidth: state.lineWidth * Math.abs(state.sx),
        color: norm(state.strokeStyle),
      });
    },
    beginPath() {
      subpaths = [];
      circles = [];
    },
    moveTo(x, y) {
      subpaths.push({ points: [[px(x), py(y)]], closed: false });
    },
    lineTo(x, y) {
      current().points.push([px(x), py(y)]);
    },
    closePath() {
      if (subpaths.length) current().closed = true;
    },
    rect(x, y, w, h) {
      subpaths.push({ points: corners(rectOf(x, y, w, h)), closed: true });
    },
    roundRect(x, y, w, h) {
      subpaths.push({ points: corners(rectOf(x, y, w, h)), closed: true });
    },
    arc(x, y, r) {
      circles.push({ x: px(x), y: py(y), r: r * Math.abs(state.sx) });
    },
    fill() {
      ops.push({
        kind: 'fillPath',
        subpaths: subpaths.map((s) => ({ ...s, points: [...s.points] })),
        circles: [...circles],
        color: norm(state.fillStyle),
        alpha: state.globalAlpha,
      });
    },
    stroke() {
      ops.push({
        kind: 'strokePath',
        subpaths: subpaths.map((s) => ({ ...s, points: [...s.points] })),
        circles: [...circles],
        lineWidth: state.lineWidth * Math.abs(state.sx),
        color: norm(state.strokeStyle),
      });
    },
    fillText(text, x, y) {
      texts.push({ text: String(text), x: px(x), y: py(y), color: norm(state.fillStyle), alpha: state.globalAlpha, font: state.font, align: state.textAlign });
    },
    strokeText(text, x, y) {
      texts.push({ text: String(text), x: px(x), y: py(y), color: norm(state.strokeStyle) });
    },
    measureText(text) {
      return { width: String(text).length * 8 };
    },
  };

  const extras = {
    canvas: { width, height },
    calls,
    texts,
    colorAt(x, y) {
      for (let i = ops.length - 1; i >= 0; i--) {
        if (!covers(ops[i], x, y)) continue;
        return ops[i].kind === 'clear' ? null : ops[i].color;
      }
      return null;
    },
    alphaAt(x, y) {
      for (let i = ops.length - 1; i >= 0; i--) {
        if (!covers(ops[i], x, y)) continue;
        return ops[i].kind === 'clear' ? null : (ops[i].alpha ?? 1);
      }
      return null;
    },
    count(name) {
      return calls.filter((c) => c.name === name).length;
    },
  };

  return new Proxy(
    {},
    {
      get(_target, key) {
        if (key in extras) return extras[key];
        if (typeof key !== 'string') return undefined;
        if (key in state && !['tx', 'ty', 'sx', 'sy'].includes(key)) return state[key];
        // Any other method is recorded and does nothing, so unusual canvas calls don't crash a test.
        return (...args) => {
          calls.push({ name: key, args });
          return methods[key]?.(...args);
        };
      },
      set(_target, key, value) {
        state[key] = value;
        return true;
      },
    },
  );
}

/**
 * Replaces requestAnimationFrame with one the test drives by hand.
 *
 *   const raf = fakeAnimationFrame();
 *   startLoop(...);        // the code under test asks for a frame
 *   raf.pending            // how many callbacks are waiting
 *   raf.frame(16)          // the "browser" runs them, passing 16 as the timestamp
 *   raf.restore()          // put the real functions back
 */
export function fakeAnimationFrame() {
  const before = {
    requestAnimationFrame: globalThis.requestAnimationFrame,
    cancelAnimationFrame: globalThis.cancelAnimationFrame,
  };
  let queue = [];
  let nextId = 1;
  const api = {
    requests: 0,
    get pending() {
      return queue.length;
    },
    frame(time) {
      const due = queue;
      queue = [];
      for (const { callback } of due) callback(time);
    },
    restore() {
      Object.assign(globalThis, before);
    },
  };
  globalThis.requestAnimationFrame = (callback) => {
    api.requests += 1;
    queue.push({ id: nextId, callback });
    return nextId++;
  };
  globalThis.cancelAnimationFrame = (id) => {
    queue = queue.filter((entry) => entry.id !== id);
  };
  return api;
}

export function sleep(ms) {
  return new Promise((r) => setTimeout(r, ms));
}
