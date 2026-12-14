import { useLayoutEffect, useRef } from 'react';
import { drawAvatar, type Face, type Mood } from '../art/avatars.js';

export const cast: Record<Face, { name: string; color: string }> = {
  master: { name: 'Master', color: '#b59aff' },
  perfect: { name: 'Perfect', color: '#ffacc7' },
  speed: { name: 'Speed Demon', color: '#ff816c' },
  wide: { name: '4-Wide', color: '#afe673' },
  counter: { name: 'Counter', color: '#7dc5ff' },
  stacker: { name: 'Stacker', color: '#ffbc68' },
  adaptive: { name: 'Adaptive', color: '#73e5d0' },
};
export const faces = Object.keys(cast) as Face[];

export function Mascot({
  face,
  mood = 'idle',
  size = 64,
  still = false,
  facing = 1,
}: {
  face: Face;
  mood?: Mood;
  size?: number;
  still?: boolean;
  facing?: number;
}) {
  const ref = useRef<HTMLCanvasElement>(null);
  const res = Math.ceil(size * Math.min(3, Math.max(2, devicePixelRatio)));
  useLayoutEffect(() => {
    const canvas = ref.current!;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // A detached mentor paints on the companion window's refresh clock.
    const view = canvas.ownerDocument.defaultView ?? window;
    const preferStill = view.matchMedia('(prefers-reduced-motion: reduce)');
    const since = view.performance.now() / 1000;
    const beat = mood === 'win' || mood === 'bliss' ? 'win' : mood === 'stun' ? 'warning' : 'drop';
    const state = { mood, since, beat: { kind: beat, at: since, power: 0.86 } };
    let frame = 0;
    let previous = -Infinity;
    let visible = false;
    const paint = (ms: number) => {
      const freeze = still || preferStill.matches;
      if (ms - previous >= 1000 / 24 || freeze) {
        drawAvatar(ctx, face, state, ms / 1000, facing, freeze);
        previous = ms;
      }
      if (!freeze && visible) frame = view.requestAnimationFrame(paint);
    };
    const start = () => {
      view.cancelAnimationFrame(frame);
      paint(view.performance.now());
    };
    start();
    if (still) return;
    const observer = new view.IntersectionObserver(([entry]) => {
      visible = entry.isIntersecting;
      start();
    });
    observer.observe(canvas);
    preferStill.addEventListener('change', start);
    return () => {
      preferStill.removeEventListener('change', start);
      observer.disconnect();
      view.cancelAnimationFrame(frame);
    };
    // Changing either canvas dimension clears its pixels even when animation is off.
  }, [face, mood, still, facing, res]);
  return (
    <canvas
      aria-hidden="true"
      className="mascot"
      ref={ref}
      width={res}
      height={res}
      style={{ width: size, height: size }}
    />
  );
}
