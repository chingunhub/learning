import { vector } from './src/pigment.js';
import { makeFrame } from './src/uniforms.js';
console.log(vector([255, 75, 30]));
const messages = [];
const gl = {
  drawingBufferWidth: 500, drawingBufferHeight: 300,
  TRIANGLES: 4,
  getUniformLocation: (_, name) => name,
  useProgram() {},
  viewport: (...size) => messages.push(size),
  uniform2f: (...values) => messages.push(values),
  uniform1f: (...values) => messages.push(values),
  drawArrays: (...args) => messages.push(args),
};
const draw = makeFrame(gl, 'water');
draw(1500, .45, false);
console.log(messages);
