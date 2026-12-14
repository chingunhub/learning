import { expect } from 'expect';
import * as subject from '../src/strip.js';
function device(width, missing = false) {
  const handle = missing ? null : {};
  const options = [],
    allocations = [],
    uploads = [],
    removed = [],
    created = [];
  let unit, bound;
  const gl = {
    TEXTURE0: 18,
    TEXTURE_2D: 19,
    TEXTURE_WRAP_S: 52,
    TEXTURE_WRAP_T: 53,
    TEXTURE_MIN_FILTER: 54,
    TEXTURE_MAG_FILTER: 55,
    CLAMP_TO_EDGE: 67,
    LINEAR: 91,
    RGBA: 4,
    UNSIGNED_BYTE: 42,
    createTexture() {
      created.push(handle);
      return handle;
    },
    activeTexture(id) {
      unit = id;
    },
    bindTexture(target, tex) {
      bound = target === gl.TEXTURE_2D && unit === gl.TEXTURE0 ? tex : null;
    },
    texParameteri(...v) {
      options.push([bound, ...v]);
    },
    texImage2D(...v) {
      allocations.push([bound, ...v]);
    },
    texSubImage2D(...v) {
      uploads.push([unit, bound, ...v]);
    },
    deleteTexture(tex) {
      removed.push(tex);
    },
  };
  const strip = subject.createStrip(gl, width);
  return {
    strip,
    handle,
    options,
    allocations,
    uploads,
    removed,
    created,
    change: () => {
      unit = -1;
      bound = null;
    },
  };
}

test(
  'An allocation failure stops here',
  () => {
    expect(() => device(3, true)).toThrow(Error);
  },
  { hint: 'Check the handle before asking WebGL to use it.' },
);

test(
  'One allocation sets aside exactly one RGBA row',
  () => {
    for (const width of [3, 17, 256]) {
      const d = device(width);
      expect(d.created).toHaveLength(1);
      expect(d.allocations).toEqual([[d.handle, 19, 0, 4, width, 1, 0, 4, 42, null]]);
      expect(d.uploads).toEqual([]);
    }
  },
  { hint: 'Call texImage2D once, with null as the initial storage.' },
);

test(
  'Linear interpolation and clamping cover both dimensions',
  () => {
    const d = device(7);
    expect(d.options).toHaveLength(4);
    for (const [name, value] of [
      [52, 67],
      [53, 67],
      [54, 91],
      [55, 91],
    ]) {
      expect(d.options).toContainEqual([d.handle, 19, name, value]);
    }
  },
  { hint: 'Configure four independent parameters on the bound texture.' },
);

test(
  'Every frame rebinds and updates in place',
  () => {
    const d = device(6);
    for (const x of [9, 11, 14]) {
      const data = new Uint8Array(24).fill(x);
      d.change();
      d.strip.update(data);
      expect(d.uploads.at(-1)).toEqual([18, d.handle, 19, 0, 0, 0, 6, 1, 4, 42, data]);
      expect(d.uploads.at(-1).at(-1)).toBe(data);
    }
    expect(d.uploads).toHaveLength(3);
    expect(d.allocations).toHaveLength(1);
    expect(d.created).toHaveLength(1);
  },
  { hint: 'Something else may have changed the binding. Select the unit again before binding.' },
);

test(
  'Closing twice or sending one late frame is safe',
  () => {
    const d = device(8);
    d.strip.dispose();
    d.strip.update(new Uint8Array(32));
    d.strip.dispose();
    expect(d.removed).toEqual([d.handle]);
    expect(d.uploads).toHaveLength(0);
  },
  { hint: 'Share a closed flag between the methods.' },
);
