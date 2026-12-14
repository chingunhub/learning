import { createStrip } from './src/strip.js';
const log = [];
const gl = {
  TEXTURE0: 1, TEXTURE_2D: 2, TEXTURE_WRAP_S: 3, TEXTURE_WRAP_T: 4,
  TEXTURE_MIN_FILTER: 5, TEXTURE_MAG_FILTER: 6, CLAMP_TO_EDGE: 7,
  LINEAR: 8, RGBA: 9, UNSIGNED_BYTE: 10,
  createTexture: () => 'sea',
  activeTexture: unit => log.push(unit),
  bindTexture: (id, name) => log.push(name),
  texParameteri: (id, k, v) => log.push([k, v]),
  texImage2D: () => log.push('allocate'),
  texSubImage2D: () => log.push('upload'),
  deleteTexture: () => log.push('release'),
};
const strip = createStrip(gl, 1);
strip.update(new Uint8Array([50, 100, 150, 255]));
strip.dispose();
strip.dispose();
console.log(log);
