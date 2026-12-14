import { useContext, useEffect, useRef, useState } from 'react';
import { schedule, type Voice } from './soundModel';
import { LabReset } from './Lab';

// No real-time audio nodes are allocated until the learner presses Listen.
// An audition owns its context, so closing the reader stops the sound too.
export function Listen({
  score,
  attack = 6,
  linear = false,
  caption,
  clock,
}: {
  score: Voice[];
  attack?: number;
  linear?: boolean;
  caption?: string;
  clock?: (ms?: number) => void;
}) {
  const sound = useRef<AudioContext | null>(null);
  const [error, setError] = useState(false);
  const [busy, setBusy] = useState(false);
  const frame = useRef(0);
  const take = useContext(LabReset);
  const settings = JSON.stringify([score, attack, linear]);
  useEffect(() => {
    setBusy(false);
    clock?.();
    return () => {
      cancelAnimationFrame(frame.current);
      void sound.current?.close();
      sound.current = null;
    };
  }, [take, settings]);
  async function play() {
    try {
      setBusy(true);
      const ctx = (sound.current ??= new AudioContext());
      if (ctx.state !== 'running') await ctx.resume();
      if (sound.current !== ctx) return;
      setError(false);
      const start = ctx.currentTime + 0.018;
      const end = schedule(ctx, start, score, attack, linear);
      const stopAt = performance.now() + end + 300;
      const follow = () => {
        if (sound.current !== ctx) return;
        const elapsed = (ctx.currentTime - start) * 1000;
        if (elapsed >= end || performance.now() >= stopAt) {
          setBusy(false);
          clock?.();
          return;
        }
        clock?.(Math.max(0, Math.floor(elapsed)));
        frame.current = requestAnimationFrame(follow);
      };
      follow();
    } catch {
      setBusy(false);
      clock?.();
      setError(true);
    }
  }
  if (typeof AudioContext === 'undefined') return <span className="lab-count">Live audio unavailable</span>;
  return (
    <div className="lab-actions">
      <button
        type="button"
        onClick={play}
        className="btn small primary"
        disabled={busy || score.length === 0}
      >
        {busy ? 'Playing…' : 'Listen'}
      </button>
      <span className="lab-count">
        {error
          ? 'Audio unavailable here. Try another browser.'
          : (caption ?? (score.length === 1 ? 'One tone' : 'One landing · ' + score.length + ' notes'))}
      </span>
    </div>
  );
}
