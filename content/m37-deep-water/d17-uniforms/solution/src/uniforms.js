export function makeFrame(gl, program) {
  const size = gl.getUniformLocation(program, 'uSize');
  const time = gl.getUniformLocation(program, 'uTime');
  const glow = gl.getUniformLocation(program, 'uHeat');

  return function draw(ms, heat, still) {
    const w = gl.drawingBufferWidth;
    const h = gl.drawingBufferHeight;
    gl.viewport(0, 0, w, h);
    gl.useProgram(program);
    gl.uniform2f(size, w, h);
    gl.uniform1f(time, still ? 0 : ms / 1000);
    gl.uniform1f(glow, Math.min(1, Math.max(0, heat)));
    gl.drawArrays(gl.TRIANGLES, 0, 3);
  };
}
