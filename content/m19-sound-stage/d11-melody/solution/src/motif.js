import { pressure } from './energy.js';
const SCALE = [0, 2, 4, 7, 9];

export function pitch(steps) {
  return 330 * 2 ** (steps / 12);
}

export function score(note) {
  const out = [{ at: 0, hz: 110, ms: 70, peak: 0.06, type: 'triangle' }];
  const power = pressure(Math.max(note.combo, note.chain, note.broke, note.lost));
  let steps = [];
  if (note.perfect) steps = [0, 4, 7, 12, 16];
  else if (note.broke > 0 || note.lost >= 3) steps = [4, 0, -5];
  else if (note.spin !== 'none') steps = [4, 7, 12];
  else if (note.rows === 4) steps = [0, 7, 12];
  else if (note.rows > 0) steps = [SCALE[(note.combo - 1) % SCALE.length]];

  for (let i = 0; i < steps.length; i++) {
    out.push({
      at: 24 + i * 64,
      hz: pitch(steps[i]),
      ms: 180 + 80 * power,
      peak: 0.045 + 0.025 * power,
      type: 'sine',
    });
  }
  return out;
}
