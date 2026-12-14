import { expect } from 'expect';
import * as subject from '../src/uniforms.js';
import { vector } from '../src/pigment.js';
function device() {
  const lookups = [],
    events = [];
  let current;
  const gl = {
    drawingBufferWidth: 320,
    drawingBufferHeight: 175,
    TRIANGLES: 4,
    useProgram(p) {
      current = p;
    },
    getUniformLocation(p, name) {
      lookups.push([p, name]);
      return { p, name };
    },
    viewport(...rect) {
      events.push(['viewport', ...rect]);
    },
    uniform1f(location, a) {
      events.push([location.name, a]);
      expect(location.p).toBe(current);
    },
    uniform2f(location, a, b) {
      events.push([location.name, a, b]);
      expect(location.p).toBe(current);
    },
    drawArrays(...args) {
      events.push(['draw', ...args]);
    },
  };
  const p = {};
  const draw = subject.makeFrame(gl, p);
  return { gl, lookups, events, p, draw };
}

test(
  'The generated colour has three decimal places per component',
  () => {
    expect(vector([255, 128, 0])).toBe('vec3(1.000, 0.502, 0.000)');
    const palette = Object.freeze([1, 202, 16]);
    expect(vector(palette)).toBe('vec3(0.004, 0.792, 0.063)');
  },
  { hint: 'Convert to fractions before formatting. The precision belongs to each component.' },
);

test(
  'Addresses are fetched once on this program',
  () => {
    const { p, lookups, events, draw } = device();
    expect(lookups.map((pair) => pair[1]).sort()).toEqual(['uHeat', 'uSize', 'uTime']);
    expect(lookups.every((pair) => pair[0] === p)).toBe(true);
    expect(events).toEqual([]);
    draw(0, 0.2, false);
    draw(50, 0.4, false);
    expect(lookups).toHaveLength(3);
  },
  { hint: 'Look up uniforms in makeFrame, outside the draw function.' },
);

test(
  'The selected program sees the current time and heat before drawing',
  () => {
    const { events, draw } = device();
    draw(1375, 0.4, false);
    expect(events).toContainEqual(['uTime', 1.375]);
    expect(events).toContainEqual(['uHeat', 0.4]);
    expect(events.at(-1)).toEqual(['draw', 4, 0, 3]);
    expect(events).toHaveLength(5);
  },
  { hint: 'Set all three uniforms after selecting the program and before drawing.' },
);

test(
  'Resize changes both the viewport and uSize on the next frame',
  () => {
    const { events, gl, draw } = device();
    for (const [w, h] of [
      [320, 175],
      [810, 444],
    ]) {
      gl.drawingBufferWidth = w;
      gl.drawingBufferHeight = h;
      events.length = 0;
      draw(160, 0.1, false);
      expect(events).toContainEqual(['viewport', 0, 0, w, h]);
      expect(events).toContainEqual(['uSize', w, h]);
    }
  },
  { hint: 'Read the actual buffer inside draw, after the caller has had a chance to resize.' },
);

test(
  'A still frame keeps the glow and stops the clock',
  () => {
    const { events, draw } = device();
    for (const [input, expected] of [
      [-0.5, 0],
      [0.65, 0.65],
      [1.3, 1],
    ]) {
      events.length = 0;
      draw(17000, input, true);
      expect(events).toContainEqual(['uHeat', expected]);
      expect(events).toContainEqual(['uTime', 0]);
    }
  },
  { hint: 'Clamp the heat independently from the clock.' },
);
