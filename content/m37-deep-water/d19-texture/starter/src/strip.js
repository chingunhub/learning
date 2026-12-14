export function createStrip(gl, width) {
  // TODO Allocate the one-row RGBA texture and choose its sampling rules.
  return {
    update(bytes) {
      // TODO Overwrite the existing row.
      return false; // Remove this placeholder when you have an upload.
    },
    dispose() {
      // TODO Release the handle once.
    },
  };
}
