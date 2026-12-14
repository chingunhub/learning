export function tide(canvas, create) {
  const gl = canvas.getContext('webgl2', { alpha: false, depth: false, antialias: false });
  let scene = null;
  let closed = false;

  function build() {
    if (!gl || scene || closed) return;
    try {
      scene = create(gl);
    } catch {
      scene = null;
    }
  }

  function lost(event) {
    event.preventDefault();
    scene = null;
  }

  canvas.addEventListener('webglcontextlost', lost);
  canvas.addEventListener('webglcontextrestored', build);
  build();

  return {
    draw(ms, heat, still) {
      if (!scene) return false;
      scene.draw(ms, heat, still);
      return true;
    },
    dispose() {
      if (closed) return;
      closed = true;
      canvas.removeEventListener('webglcontextlost', lost);
      canvas.removeEventListener('webglcontextrestored', build);
      scene?.dispose();
      scene = null;
    },
  };
}
