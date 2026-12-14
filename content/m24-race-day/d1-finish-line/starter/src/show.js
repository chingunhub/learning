// A player's visual clock. Older landings can finish playing after the next one starts.
import { advance } from '../studio/director.js';
import { score } from '../studio/motif.js';
import { play } from '../studio/synth.js';
import { makeBurst } from '../studio/shards.js';
import { target, follow } from '../studio/sky.js';

export function show() {
  return { heat: 0, time: 0, marks: [], title: '', note: null, age: 0 };
}

export function animate(fx, game, dt, note = null) {
  fx.time += dt;
  fx.heat = follow(fx.heat, target(game.combo, game.backToBack), dt);
  if (note) note = { ...note, burst: makeBurst(note) };
  const result = advance(fx, dt, note);
  fx.marks = result.marks;
  fx.title = result.title;
  fx.age += dt;
  if (note) {
    fx.age = 0;
    fx.note = note;
  }
}

export function speaker() {
  let ctx;
  let enabled = false;
  return {
    enable(on) {
      enabled = on;
      if (!enabled || !window.AudioContext) return;
      ctx ??= new AudioContext();
      if (ctx.state === 'suspended') ctx.resume().catch(() => {});
    },
    hit(note, scale = 1) {
      if (!enabled || !ctx) return;
      const sounds = score(note);
      if (note.perfect) {
        for (const [i, hz] of [987.77, 1318.51, 1975.53].entries())
          sounds.push({ hz, at: 340 + i * 78, ms: 560 - i * 77, peak: 0.038, type: 'sine' });
      }
      play(
        ctx,
        sounds.map((n) => ({ ...n, peak: n.peak * scale })),
      );
    },
    melody(notes) {
      if (enabled && ctx) play(ctx, notes);
    },
    close() {
      ctx?.close().catch(() => {});
      ctx = undefined;
    },
  };
}
