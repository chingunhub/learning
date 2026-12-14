export function tide(canvas, create) {
  // TODO Ask for a WebGL 2 context and try to build the first scene.

  // TODO Listen for loss and restoration.

  return {
    draw(ms, heat, still) {
      // TODO Tell the stage whether this frame was drawn.
      return false;
    },
    dispose() {
      // TODO Unsubscribe and release any live scene.
    },
  };
}
