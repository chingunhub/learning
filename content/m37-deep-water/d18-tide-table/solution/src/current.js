import { ribbon } from './sky.js';

export function pack(bytes, seconds, heat, wave = ribbon) {
  const count = bytes.length / 4;
  for (let i = 0; i < count; i++) {
    const x = (i + 0.5) / count;
    for (let layer = 0; layer < 3; layer++) {
      const height = wave(x, seconds, heat, layer);
      const unit = Math.max(0, Math.min(1, height));
      bytes[i * 4 + layer] = Math.round(unit * 255);
    }
    bytes[i * 4 + 3] = 255;
  }
  return bytes;
}
