import { useEffect, useRef, useState } from 'react';
import { Lab } from './Lab';
import { Choices, Range } from './LabWidgets';

function useClock(end: number, start: number) {
  const [at, show] = useState(start),
    [playing, play] = useState(false);
  const from = useRef(0);
  useEffect(() => {
    if (!playing) return;
    let id = 0;
    const origin = performance.now();
    const loop = (now: number) => {
      const t = Math.min(end, Math.round(from.current + Math.max(0, now - origin) * 0.5));
      show(t);
      if (t < end) id = requestAnimationFrame(loop);
      else play(false);
    };
    id = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(id);
  }, [playing, end]);
  const seek = (n: number) => {
    play(false);
    show(n);
  };
  const controls = (
    <div className="feel-clock">
      <button
        className="btn small"
        onClick={() => {
          from.current = at === end ? 0 : at;
          play(!playing);
        }}
      >
        {playing ? 'Pause' : at === end ? 'Replay' : 'Play ½×'}
      </button>
      <Range label="Age" max={end} value={at} onChange={seek} unit=" ms" />
    </div>
  );
  return { at, seek, controls };
}

export function Rise() {
  const { at, seek, controls } = useClock(900, 450);
  const t = at / 900;
  const ease = (u: number) => 1 - (1 - u) ** 2;
  const rise = 48 * ease(t);
  return (
    <Lab
      title="One clock, three jobs"
      reset={() => seek(450)}
      result={`At ${Math.round(t * 100)}% of its life, the eased piece has risen ${rise.toFixed(1)} px. Alpha is ${(1 - t).toFixed(2)}. ${t === 1 ? 'Now discard the effect.' : 'The fade follows age directly. Only height uses easing.'}`}
    >
      <svg
        className="feel-stage"
        viewBox="0 0 460 178"
        role="img"
        aria-label="Linear and eased rise side by side"
      >
        {[0, 1].map((i) => {
          const x = 117 + i * 226,
            curve = (u: number) => (i ? ease(u) : u);
          return (
            <g key={i}>
              <text x={x} y="22" textAnchor="middle" fontSize="14" fill="#dbe4ff">
                {i ? 'Ease out' : 'Linear'}
              </text>
              <path d={`M${x - 80} 47h160M${x - 80} 143h160`} stroke="#52648a" strokeDasharray="3 4" />
              {Array.from({ length: 11 }, (_, j) => (
                <circle
                  key={j}
                  r="2.8"
                  cx={x - 60}
                  cy={143 - 96 * curve(j / 10)}
                  fill={j / 10 <= t ? '#9cecdc' : '#596385'}
                />
              ))}
              <g opacity={1 - t} transform={`translate(${x},${143 - 96 * curve(t)})`}>
                {[
                  [0, -1],
                  [-1, 0],
                  [0, 0],
                  [1, 0],
                ].map(([dx, dy], j) => (
                  <rect key={j} x={dx * 17 - 8} y={dy * 17} rx="3" width="16" height="16" fill="#76c6ff" />
                ))}
              </g>
              <text x={x + 57} y="115" fill="#c5cfec" textAnchor="middle" fontSize={13}>
                {(48 * curve(t)).toFixed(1)} px
              </text>
            </g>
          );
        })}
      </svg>
      {controls}
    </Lab>
  );
}

// Keep the step order used in the early drill. Compare it against integration at constant gravity.
function trace(time: number, gravity: number, step: number, corrected: boolean) {
  const points = [[0, 0]];
  let y = 0,
    v = -0.24;
  for (let t = 0; t < time; t += step) {
    const dt = Math.min(step, time - t);
    y += v * dt + (corrected ? (gravity * dt * dt) / 2 : 0);
    v += gravity * dt;
    points.push([(t + dt) * 0.19, y]);
  }
  return { points, v, y };
}
export function Shatter() {
  const { at, seek, controls } = useClock(700, 445);
  const [step, tune] = useState(100),
    [smooth, set] = useState(false);
  const coarse = trace(at, 0.0015, step, smooth),
    fine = trace(at, 0.0015, 5, true);
  const error = Math.abs(coarse.y - fine.y);
  return (
    <Lab
      title="How far can a slow frame miss?"
      reset={() => {
        seek(445);
        tune(100);
        set(false);
      }}
      result={`Same final speed (${fine.v.toFixed(3)} px/ms), ${error.toFixed(2)} px between heights. ${
        smooth
          ? 'Average speed during the step accounts for gravity inside that frame.'
          : 'Using only the starting speed misses some downward travel. Try shorter steps.'
      }`}
    >
      <svg
        viewBox="0 0 460 232"
        className="feel-stage"
        role="img"
        aria-label="A burst of shards mirrored around the counter. Its rightmost shard follows the measured trajectory."
      >
        <defs>
          <linearGradient id="tracer" x1="0" y1="0" x2="1" y2="1">
            <stop stopColor="#ffdd85" />
            <stop offset="1" stopColor="#fb787e" />
          </linearGradient>
        </defs>
        <g transform="translate(230 54) scale(1.35 .86)">
          <line x1="-160" x2="160" y1="0" y2="0" stroke="#394466" strokeDasharray="3 4" />
          {[-1, 1].map((side) => (
            <g key={side} transform={`scale(${side} 1)`}>
              <polyline
                points={fine.points.map((p) => p.join(',')).join(' ')}
                stroke="#7edbd4"
                strokeWidth="2"
                fill="none"
              />
              <polyline
                points={coarse.points.map((p) => p.join(',')).join(' ')}
                stroke="#ffc461"
                fill="none"
                strokeWidth="2"
                strokeDasharray="4 3"
              />
              {coarse.points
                .slice(0, -1)
                .map(([x, y], i) => step >= 30 && <circle key={i} r="2" cx={x} cy={y} fill="#ffdb9b" />)}
              <circle cx={at * 0.19} cy={fine.y} r="5" stroke="#7edbd4" fill="#102330" strokeWidth="2" />
              <rect x={at * 0.19 - 4} y={coarse.y - 5} width="8" height="10" fill="#ffc461" />
            </g>
          ))}
        </g>
        <g opacity={1 - at / 700}>
          {Array.from({ length: 24 }, (_, i) => {
            const dx = 0.24 * Math.sin(7.4 * i),
              vy = -0.27 + ((i * 13) % 19) * 0.011;
            const dy = coarse.y + (vy + 0.24) * at;
            return (
              <rect
                key={i}
                rx="1.5"
                x="-3.5"
                y="-3.5"
                width="7"
                height="7"
                fill="url(#tracer)"
                transform={`translate(${230 + dx * at} ${54 + dy * 0.86}) rotate(${at * 0.22 * ((i % 4) - 1)})`}
              />
            );
          })}
        </g>
        <text fill="#ffc461" x="16" y="218" fontSize="14">
          Simulated step
        </text>
        <text fill="#7edbd4" x="444" y="218" fontSize="14" textAnchor="end">
          Continuous arc
        </text>
      </svg>
      {controls}
      <Range label="Frame time" min={5} max={100} step={5} value={step} onChange={tune} unit=" ms" />
      <label>
        <input type="checkbox" checked={smooth} onChange={() => set(!smooth)} /> Add the missing ½ × gravity ×
        dt² to each vertical step
      </label>
    </Lab>
  );
}

type Name = 'lock' | 'clear' | 'quad' | 'spin' | 'perfect' | 'break';
const sounds: Record<Name, [number, number, OscillatorType]> = {
  lock: [160, 45, 'triangle'],
  clear: [520, 90, 'sine'],
  quad: [660, 180, 'sine'],
  spin: [780, 160, 'triangle'],
  perfect: [990, 320, 'sine'],
  break: [110, 220, 'sawtooth'],
};
const examples: { name: string; all: Name[] }[] = [
  { name: 'No clear', all: ['lock'] },
  { name: 'Spin double', all: ['spin', 'clear', 'lock'] },
  { name: 'Perfect quad', all: ['perfect', 'quad', 'clear', 'lock'] },
  { name: 'End a chain', all: ['clear', 'lock', 'break'] },
];
function amplitude(t: number, duration: number) {
  if (t >= duration) return 0;
  return Math.exp(-6.55 * (t < 8 ? 1 - t / 8 : (t - 8) / (duration - 8)));
}
function play(ctx: AudioContext, cues: Name[]) {
  const now = ctx.currentTime + 0.01;
  for (const cue of cues) {
    const [frequency, ms, wave] = sounds[cue];
    const oscillator = ctx.createOscillator(),
      gain = ctx.createGain();
    oscillator.type = wave;
    oscillator.frequency.value = frequency;
    gain.gain.setValueAtTime(0.0001, now);
    gain.gain.exponentialRampToValueAtTime(0.065 / Math.sqrt(cues.length), now + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, now + ms / 1000);
    oscillator.connect(gain).connect(ctx.destination);
    oscillator.start(now);
    oscillator.stop(now + ms / 1000 + 0.02);
  }
}
export function Cues() {
  const [caseId, choose] = useState(2),
    [all, mix] = useState(false);
  const [error, fail] = useState(false);
  const audio = useRef<AudioContext | null>(null),
    busy = useRef(0);
  useEffect(
    () => () => {
      void audio.current?.close().catch(() => {});
      audio.current = null;
    },
    [],
  );
  const example = examples[caseId];
  const cues = example.all.filter((name, i) => all || i === 0 || name === 'break');
  async function listen() {
    if (busy.current > performance.now()) return;
    busy.current = performance.now() + 360;
    try {
      const ctx = (audio.current ??= new AudioContext());
      if (ctx.state === 'suspended') await ctx.resume();
      if (ctx !== audio.current) return;
      play(ctx, cues);
      fail(false);
    } catch {
      fail(true);
    }
  }
  return (
    <Lab
      title="Mix a landing by ear"
      reset={() => {
        choose(2);
        mix(false);
        fail(false);
      }}
      result={
        error
          ? 'Audio is unavailable here. The timing and priority still work.'
          : `${example.name} plays ${cues.join(' + ')}. ${all ? 'Every matching rule gets a voice.' : 'First match wins. A broken chain can still sound underneath it.'}`
      }
    >
      <Choices options={examples.map((e) => e.name)} current={caseId} select={choose} />
      <div className="sound-bars">
        {example.all.map((name) => {
          const [hz, duration, wave] = sounds[name],
            active = cues.includes(name);
          return (
            <div key={name} data-active={active}>
              <span>
                {name}
                <small>{hz} Hz</small>
              </span>
              <svg
                viewBox="0 0 320 38"
                preserveAspectRatio="none"
                role="img"
                aria-label={`${wave} amplitude over ${duration} ms, ${active ? 'on' : 'off'}`}
              >
                <path d="M0 19H320" stroke="var(--line-strong)" />
                <path
                  d={`M0 19 ${Array.from({ length: duration + 1 }, (_, i) => 'L' + i + ' ' + (19 - 17 * amplitude(i, duration))).join(' ')} V19 Z`}
                  fill="currentColor"
                  opacity=".45"
                />
                <line x1={duration} x2={duration} y1={5} y2={33} stroke="currentColor" />
              </svg>
              <span>
                {duration} ms<small>{wave}</small>
              </span>
            </div>
          );
        })}
      </div>
      <div className="lab-actions">
        <Choices
          label="Mix"
          current={Number(all)}
          options={['Priority', 'Stack all']}
          select={(i) => mix(Boolean(i))}
        />
        <button type="button" className="btn primary small" onClick={listen}>
          Listen
        </button>
      </div>
    </Lab>
  );
}
