import { useEffect, useId, useRef, useState } from 'react';
import { letterCounter } from '../../../sandbox/badge';
import { Lab } from './Lab';
import { Choices, Range } from './LabWidgets';
import { Timeline } from './MotionLabs';

export function Pressure() {
  const [n, change] = useState(24),
    [age, seek] = useState(70),
    [still, set] = useState(false);
  const canvas = useRef<HTMLCanvasElement>(null);
  const p = n / (n + 8),
    motion = still ? 0 : p * p;
  const noise = Math.sin(age / 47) * 0.7 + Math.sin(age / 13) * 0.3;
  useEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    ctx.fillStyle = '#11172b';
    ctx.fillRect(0, 0, 480, 170);
    ctx.save();
    ctx.translate(104, 84);
    ctx.scale(1.9, 1.9);
    letterCounter(
      ctx,
      n,
      { power: p, dx: motion * 3 * noise, lean: motion * 0.075 * Math.sin(age / 73), scale: 1 + p * 0.1 },
      still ? 0 : age,
    );
    ctx.restore();
    for (let i = 0; i < 2; i++) {
      const x = 232,
        y = 57 + 63 * i;
      ctx.font = '600 14px system-ui';
      ctx.fillStyle = '#bbcee7';
      ctx.fillText(i ? 'Motion budget' : 'Pressure', x, y - 12);
      ctx.fillStyle = '#2a3455';
      ctx.fillRect(x, y, 212, 9);
      ctx.fillStyle = i ? '#7ee9d4' : '#ffc46b';
      ctx.fillRect(x, y, 212 * (i ? motion : p), 9);
    }
  }, [n, p, age, motion, still, noise]);
  return (
    <Lab
      title="Charge the counter"
      reset={() => {
        change(24);
        seek(70);
        set(false);
      }}
      result={`${Math.round(p * 100)}% pressure. The motion uses ${Math.round(motion * 100)}% of its range. The next clear adds ${(((n + 1) / (n + 9) - p) * 100).toFixed(2)} percentage points of pressure.`}
    >
      <canvas
        className="motion-panel"
        ref={canvas}
        width={960}
        height={340}
        role="img"
        aria-label={'B2B ' + n + ' and its two motion meters'}
      />
      <Range label="B2B" value={n} onChange={change} max={80} />
      <Timeline length={1800} now={age} at={seek} />
      <label className="lab-check">
        <input type="checkbox" checked={still} onChange={(e) => set(e.target.checked)} /> Hold the outline
        still
      </label>
    </Lab>
  );
}
const signed = (n: number) => (n >= 0 ? '+' + n.toFixed(2) : n.toFixed(2));
export function Arc() {
  const [age, seek] = useState(310),
    [speed, impulse] = useState(-6),
    [spin, rotate] = useState(8);
  const flight = useId();
  const delay = 70,
    life = 820;
  const t = Math.max(0, (age - delay) / 1000);
  const elapsed = t * 1000;
  const pos = (seconds: number) => ({
    x: 60 + 400 * seconds,
    y: 150 + 34 * (speed * seconds + 10 * seconds ** 2),
  });
  const { x, y } = pos(t);
  const visible = age >= delay && elapsed < life;
  const angle = spin * t,
    opacity = visible ? (1 - elapsed / life) ** 2 : 0;
  return (
    <Lab
      title="A fragment has its own clock"
      reset={() => {
        seek(310);
        impulse(-6);
        rotate(8);
      }}
      result={
        age < delay
          ? 'Waiting at the origin. This fragment has a 70 ms delay.'
          : !visible
            ? 'The fragment has expired. Drawing it again would waste the frame.'
            : `Age ${Math.round(elapsed)} ms · Vertical velocity ${signed(speed + 20 * t)} cells/s · Turn ${signed(angle)} rad · Opacity ${opacity.toFixed(2)}`
      }
    >
      <svg
        className="motion-panel"
        role="img"
        viewBox="0 0 460 230"
        aria-label="Trajectory with vertical velocity and rotating fragment"
      >
        <rect width="460" height="230" fill="#131b31" rx="10" />
        <defs>
          <clipPath id={flight}>
            <rect width="460" height="230" rx="10" />
          </clipPath>
        </defs>
        <g clipPath={`url(#${flight})`}>
          {Array.from({ length: 6 }, (_, i) => (
            <path key={i} d={'M0 ' + (14 + i * 34) + 'h460'} stroke="#26304c" />
          ))}
          <path d="M60 150H408" stroke="#638a9b" strokeDasharray="4 4" />
          <polyline
            points={Array.from({ length: 83 }, (_, i) => {
              const a = pos(i / 100);
              return a.x + ',' + a.y;
            }).join(' ')}
            stroke="#e1a264"
            strokeWidth={2}
            strokeDasharray="5 5"
            fill="none"
          />
          {Array.from({ length: 9 }, (_, i) => {
            const a = pos(i * 0.1);
            return <circle key={i} cx={a.x} cy={a.y} r={3} fill="#ffd49b" />;
          })}
          {visible && (
            <g transform={`translate(${x} ${y})`}>
              <line y2={Math.min(45, Math.max(-45, 6 * (speed + 20 * t)))} stroke="#80ffdb" strokeWidth="4" />
              <g transform={'rotate(' + (angle * 180) / Math.PI + ')'} opacity={opacity}>
                <rect
                  x="-16"
                  y="-16"
                  width="32"
                  height="32"
                  rx="6"
                  fill="#de9afa"
                  stroke="#f8e3ff"
                  strokeWidth="2"
                />
                <path d="M-11 -11H9L-11 -5Z" fill="#fff" />
              </g>
            </g>
          )}
        </g>
      </svg>
      <Range label="Launch" value={speed} onChange={impulse} min={-10} max={-4} unit=" cells/s" />
      <Range label="Spin" value={spin} onChange={rotate} min={-15} max={15} unit=" rad/s" />
      <Timeline length={900} rate={0.5} now={age} at={seek} />
    </Lab>
  );
}

// A signed-depth probe for just three cases. The learner derives the other masks.
export function Probe() {
  const [mode, set] = useState(0),
    [u, across] = useState(50),
    [v, down] = useState(44);
  const x = u / 100,
    y = v / 100;
  const neck = (x: number) => 0.495 - 0.094 * Math.sin(Math.PI * x) ** 4;
  const d =
    mode === 0
      ? neck(x) - y
      : mode === 1
        ? 0.495 - Math.hypot(x, y)
        : Math.hypot(Math.max(0, 0.73 - x), Math.max(0, 0.73 - y)) - 0.235;
  const path = [
    'M0 0 H200 V99 ' +
      Array.from({ length: 101 }, (_, i) => 'L' + (200 - i * 2) + ' ' + neck(1 - i / 100) * 200).join(' ') +
      'Z',
    'M0 0H99A99 99 0 0 1 0 99Z',
    'M0 0H200V99H146A47 47 0 0 0 99 146V200H0Z',
  ][mode];
  return (
    <Lab
      title="Touch the film"
      reset={() => {
        set(0);
        across(50);
        down(44);
      }}
      result={`Depth ${signed(d)}. ${Math.abs(d) < 0.00001 ? 'Right on the boundary.' : d > 0 ? 'Inside the bubble.' : 'Outside the bubble.'} ${mode === 0 ? 'Here the lower edge is at y = ' + neck(x).toFixed(3) + '.' : mode === 1 ? 'Measure from the top left.' : 'Round the missing corner from the inside.'}`}
    >
      <Choices options={['Neck · 3', 'One · 1', 'Notch · 7']} current={mode} select={set} />
      <div className="lab-pair">
        <svg
          className="motion-probe"
          role="img"
          viewBox="-8 -8 216 216"
          aria-label="Sample between four cell centres"
          onPointerDown={(e) => {
            const n = e.currentTarget;
            const pt = new DOMPoint(e.clientX, e.clientY).matrixTransform(n.getScreenCTM()?.inverse());
            const clamp = (v: number) => Math.min(100, Math.max(0, Math.round(v / 2)));
            across(clamp(pt.x));
            down(clamp(pt.y));
          }}
        >
          <rect width="200" height="200" rx="6" fill="#0d1832" />
          <path d={path} fill="#309abb" stroke="#94f5ee" strokeWidth="2" />
          <path d={`M0 ${v * 2}H200 M${u * 2} 0V200`} strokeDasharray="4 3" stroke="#a6bbc6" />
          <circle cx={u * 2} cy={v * 2} r={6} fill="#ffca82" stroke="#1b152b" strokeWidth="2" />
        </svg>
        <div className="lab-options">
          <Range label="x" value={u} max={100} onChange={across} readout={x.toFixed(2)} />
          <Range label="y" value={v} max={100} onChange={down} readout={y.toFixed(2)} />
        </div>
      </div>
    </Lab>
  );
}
export function Glint() {
  const [azimuth, turn] = useState(233),
    [depth, move] = useState(10);
  const angle = (azimuth * Math.PI) / 180,
    dx = Math.cos(angle),
    dy = Math.sin(angle);
  const dot = -dx * 0.6 - dy * 0.8;
  const light = Math.max(0, dot) ** 8 * Math.exp(-(((depth / 100 - 0.1) * 31) ** 2));
  const tint = useId(),
    shine = useId(),
    r = 79 - 1.58 * depth,
    x = 122 + r * dx,
    y = 122 + r * dy;
  return (
    <Lab
      title="Catch the reflection"
      reset={() => {
        turn(233);
        move(10);
      }}
      result={`Normal (${dx.toFixed(2)}, ${dy.toFixed(2)}) · Dot ${dot.toFixed(2)} · Reflection ${(light * 100).toFixed(1)}%. ${dot <= 0 ? 'This side faces away from the light.' : 'Try a small change in depth.'}`}
    >
      <div className="lab-pair">
        <svg
          role="img"
          className="motion-probe"
          viewBox="0 0 244 244"
          aria-label="Bubble with direction to the light, surface normal and sampled point"
        >
          <defs>
            <radialGradient id={tint} cx=".52" cy=".51" r=".52">
              {['#212d62', '#2a3877', '#854a98', '#74e4f9', '#ffeea5', '#ab78d7', '#efffff'].map((c, i) => (
                <stop key={i} offset={[0, 0.55, 0.74, 0.8, 0.85, 0.91, 0.98][i]} stopColor={c} />
              ))}
            </radialGradient>
            <radialGradient id={shine}>
              <stop offset={0} stopColor="#fff" />
              <stop offset={0.4} stopColor="#fff" stopOpacity=".75" />
              <stop offset={1} stopColor="#fff" stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width={244} height={244} rx="12" fill="#10182c" />
          <circle
            cx="122"
            cy="122"
            r="79"
            fill={`url(#${tint})`}
            stroke="white"
            strokeOpacity=".8"
            strokeWidth="2"
          />
          <ellipse cx="84" cy="72" rx="29" ry="13" fill={`url(#${shine})`} transform="rotate(-36 84 72)" />
          <path d="M122 122L56 34 M56 45V34L66 37" stroke="white" fill="none" strokeDasharray="3 2" />
          <g transform={`translate(${x} ${y}) rotate(${azimuth})`}>
            <path d="M0 0H38L31 -5 M38 0L31 5" stroke="#ffca6f" strokeWidth="2.5" fill="none" />
            <circle r="6" fill="#191e41" stroke="#ffcb72" strokeWidth="2" />
            <circle r={3 * light} fill="#fff" />
          </g>
        </svg>
        <div className="lab-options">
          <Range label="Normal" max={360} value={azimuth} onChange={turn} unit="°" />
          <Range label="Depth" max={40} value={depth} onChange={move} readout={(depth / 100).toFixed(2)} />
          <div className="lab-actions">
            <button className="btn small" onClick={() => turn(233)}>
              Face light
            </button>
            <button className="btn small" onClick={() => turn(53)}>
              Turn away
            </button>
          </div>
        </div>
      </div>
    </Lab>
  );
}

export function Sky() {
  const [age, seek] = useState(400),
    [n, charge] = useState(24),
    [rise, mode] = useState(0);
  const paint = useRef<HTMLCanvasElement>(null);
  const value = n / (n + 8),
    duration = rise === 0 ? 400 : 900;
  const heat = value * (rise === 0 ? 1 - 2 ** (-age / duration) : 2 ** (-age / duration));
  useEffect(() => {
    const ctx = paint.current?.getContext('2d');
    if (!ctx) return;
    const t = age / 1000;
    ctx.setTransform(2, 0, 0, 2, 0, 0);
    const sky = ctx.createLinearGradient(0, 20, 0, 216);
    sky.addColorStop(0, '#12132c');
    sky.addColorStop(1, '#6d73bb');
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, 550, 240);
    for (let i = 0; i < 90; i++) {
      ctx.fillStyle = 'rgba(231,241,255,' + (0.25 + 0.2 * Math.cos(i * 7.32 + t)) + ')';
      ctx.fillRect((i * 43.05) % 556, (103 + i * 72.4) % 174, 2, 2);
    }
    ctx.globalCompositeOperation = 'lighter';
    for (let j = 0; j < 2; j++)
      for (let x = 0; x < 550; x += 2) {
        const u = x / 550;
        const wave = Math.sin(u * 7 + t + j) * 0.12 + Math.sin(u * 21 - t * 1.6) * 0.045;
        const y = (0.6 + wave - 0.16 * heat + 0.08 * j) * 210;
        const h = 65 + 18 * Math.cos(7 * u + 0.5 * t) + 35 * heat;
        const g = ctx.createLinearGradient(x, y - h, x, y + 4);
        const c = j ? '95,242,204' : '186,86,237';
        g.addColorStop(0, 'rgba(' + c + ',0)');
        g.addColorStop(0.82, 'rgba(' + c + ',' + (0.23 + heat * 0.5) + ')');
        g.addColorStop(1, 'rgba(' + c + ',0)');
        ctx.fillStyle = g;
        ctx.globalAlpha = 0.64 + 0.25 * Math.cos(17 * x) + 0.11 * Math.sin(3 * x);
        ctx.fillRect(x, y - h, 2, h + 5);
      }
    ctx.globalAlpha = 1;
    ctx.globalCompositeOperation = 'source-over';
    for (let j = 0; j < 3; j++) {
      ctx.fillStyle = ['#46538a', '#202f5f', '#111c3f'][j];
      ctx.beginPath();
      ctx.moveTo(0, 240);
      for (let i = 0; i <= 100; i++) {
        const x = i * 5.55;
        const y =
          188 +
          12 * j +
          16 * Math.sin(x * 0.017 - j) +
          10 * Math.sin(x * 0.052 + j * 2) +
          5 * Math.cos(16.9 * i);
        ctx.lineTo(x, y);
      }
      ctx.lineTo(550, 240);
      ctx.fill();
    }
  }, [age, heat]);
  return (
    <Lab
      title="Let the sky catch up"
      result={`Target ${(rise === 0 ? value : 0).toFixed(3)} · Heat ${heat.toFixed(3)}. After ${duration} ms, half the original gap remains.`}
      reset={() => {
        seek(400);
        mode(0);
        charge(24);
      }}
    >
      <canvas
        width="1100"
        height="480"
        ref={paint}
        className="motion-panel"
        role="img"
        aria-label="Two ribbons of light following a change in heat"
      />
      <Choices
        options={['Build up', 'Cool down']}
        current={rise}
        select={(i) => {
          mode(i);
          seek(0);
        }}
      />
      <Range label="Chain" value={n} max={48} onChange={charge} />
      <Timeline length={3600} now={age} at={seek} step={20} />
    </Lab>
  );
}
