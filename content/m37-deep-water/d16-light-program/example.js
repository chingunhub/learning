import { buildProgram } from './src/compile.js';

// Change the second string to 'bad' to try a compiler error.
const released = [];
const gl = {
  VERTEX_SHADER: 1, FRAGMENT_SHADER: 2,
  COMPILE_STATUS: 3, LINK_STATUS: 4,
  createShader: kind => ({ kind }),
  shaderSource: (s, text) => s.text = text,
  compileShader: s => s.ok = s.text !== 'bad',
  getShaderParameter: s => s.ok,
  getShaderInfoLog: s => 'Check ' + s.kind,
  createProgram: () => ({ count: 0 }),
  attachShader: p => p.count++,
  linkProgram: p => p.ok = p.count === 2,
  getProgramParameter: p => p.ok,
  deleteShader: s => released.push(s.kind),
  deleteProgram: () => released.push('program'),
};
try {
  const result = buildProgram(gl, 'vertex', 'fragment');
  console.log(result);
} catch (err) {
  console.log(err.message);
}
console.log(released);
