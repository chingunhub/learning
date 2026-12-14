// Map a palette from RGB bytes to a piece of shader source.
export function vector(rgb) {
  // TODO Turn the three byte values into a GLSL colour.
  return 'vec3(0.600, 0.600, 0.600)';
}

// These are design choices. The preview recompiles whenever you edit this file.
// Try changing a colour first. Then change what heat does to the two end points.
export function pigments() {
  const deep = vector([28, 182, 255]);
  const warm = vector([246, 64, 165]);
  return `vec3 pigment(float kind, float heat) {
    vec3 cold = mix(${deep}, ${warm}, kind);
    vec3 hot = mix(${warm}, vec3(1.0, 0.56, 0.14), kind);
    return mix(cold, hot, heat);
  }`;
}
