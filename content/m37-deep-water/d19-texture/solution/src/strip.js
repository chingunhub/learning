export function createStrip(gl, width) {
  const texture = gl.createTexture();
  if (!texture) throw new Error('No texture available');
  const target = gl.TEXTURE_2D;
  function select() {
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(target, texture);
  }

  select();
  gl.texParameteri(target, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
  gl.texParameteri(target, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(target, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texImage2D(target, 0, gl.RGBA, width, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);

  let closed = false;
  return {
    update(bytes) {
      if (closed) return;
      select();
      gl.texSubImage2D(target, 0, 0, 0, width, 1, gl.RGBA, gl.UNSIGNED_BYTE, bytes);
    },
    dispose() {
      if (closed) return;
      gl.deleteTexture(texture);
      closed = true;
    },
  };
}
