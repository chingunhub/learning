import { expect } from 'expect';
import * as subject from '../src/compile.js';
// A tiny recording device for the JavaScript side of the API.
function device(bad = '') {
  const made = [],
    removed = [],
    programs = [],
    info = [];
  const gl = {
    VERTEX_SHADER: 41,
    FRAGMENT_SHADER: 67,
    COMPILE_STATUS: 8,
    LINK_STATUS: 12,
    createShader(type) {
      if (bad === 'allocation' && type === gl.FRAGMENT_SHADER) return null;
      const shader = { type };
      made.push(shader);
      return shader;
    },
    shaderSource(shader, source) {
      shader.source = source;
    },
    compileShader(shader) {
      shader.compiled = shader.source !== bad;
    },
    getShaderParameter(shader, which) {
      if (which === gl.COMPILE_STATUS) return shader.compiled;
    },
    getShaderInfoLog(shader) {
      info.push(shader);
      return shader.source + ' diagnostic';
    },
    deleteShader(shader) {
      if (shader) removed.push(shader);
    },
    createProgram() {
      if (bad === 'program') return null;
      const p = { pair: [] };
      programs.push(p);
      return p;
    },
    attachShader(program, shader) {
      program.pair.push(shader);
    },
    detachShader() {},
    linkProgram(program) {
      program.linked =
        bad !== 'link' && program.pair.length === 2 && program.pair.every((s) => s.compiled);
    },
    getProgramParameter(p, which) {
      if (which === gl.LINK_STATUS) return p.linked;
    },
    getProgramInfoLog(p) {
      info.push(p);
      return 'two names disagree';
    },
    deleteProgram(p) {
      if (p) removed.push(p);
    },
  };
  const run = () => subject.buildProgram(gl, 'vertex lines', 'fragment lines');
  return { run, gl, made, programs, removed, info };
}

test(
  'Both sources compile under the correct kinds',
  () => {
    const { made, programs, gl, run } = device();
    const result = run();
    expect(made).toHaveLength(2);
    expect(made).toContainEqual({ type: gl.VERTEX_SHADER, source: 'vertex lines', compiled: true });
    expect(made).toContainEqual({
      type: gl.FRAGMENT_SHADER,
      source: 'fragment lines',
      compiled: true,
    });
    expect(result).toBe(programs[0]);
    expect(result.linked).toBe(true);
    expect(new Set(result.pair)).toEqual(new Set(made));
  },
  { hint: 'Compile the two stages separately, then attach both to one program.' },
);

test(
  'A working program survives cleanup',
  () => {
    const { made, removed, run } = device();
    const program = run();
    expect(removed).toHaveLength(2);
    expect(removed).not.toContain(program);
    expect(new Set(removed)).toEqual(new Set(made));
  },
  { hint: 'Release each shader. Leave the returned program to the caller.' },
);

test(
  'A shader error carries its own log and stops the build',
  () => {
    for (const bad of ['vertex lines', 'fragment lines']) {
      const { made, removed, run, info, programs } = device(bad);
      expect(run).toThrow(bad + ' diagnostic');
      expect(made.length).toBe(bad === 'vertex lines' ? 1 : 2);
      expect(info).toContain(made.at(-1));
      expect(new Set(removed)).toEqual(new Set([...made, ...programs]));
      expect(removed).toHaveLength(made.length + programs.length);
    }
  },
  { hint: 'A shader that failed to compile still has a handle. Track it before the check.' },
);

test(
  'A bad pair releases both stages and the program',
  () => {
    const { made, removed, programs, run } = device('link');
    expect(run).toThrow('two names disagree');
    expect(removed).toHaveLength(3);
    expect(new Set(removed)).toEqual(new Set([...made, ...programs]));
  },
  { hint: 'Look up LINK_STATUS on the combined program.' },
);

test(
  'A missing allocation leaves no stray handles',
  () => {
    for (const fail of ['allocation', 'program']) {
      const { made, removed, run } = device(fail);
      expect(run).toThrow(Error);
      expect(made.length).toBe(fail === 'allocation' ? 1 : 2);
      expect(new Set(removed)).toEqual(new Set(made));
    }
  },
  { hint: 'Even an early exit should reach cleanup.' },
);
