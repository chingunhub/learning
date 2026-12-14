import { useId, useState, type PointerEvent } from 'react';
import { Lab } from './Lab';
import { Range, Choices } from './LabWidgets';
import { Timeline } from './MotionLabs';

const series = (n: number) => Array.from({ length: n }, (_, i) => i);
const axis = '#7184a0',
  paper = '#dbeaff',
  mint = '#69efdc',
  amber = '#ffc681';
const dark = '#08162b';
const clamp = (n: number, high = 1) => Math.min(high, Math.max(0, n));
const mono = { fontSize: 15, fontFamily: 'var(--mono)' };
function cursor(event: PointerEvent<SVGSVGElement>) {
  const svg = event.currentTarget;
  const matrix = svg.getScreenCTM();
  if (!matrix) return { x: 0, y: 0 };
  return new DOMPoint(event.clientX, event.clientY).matrixTransform(matrix.inverse());
}

export function SamplePoint() {
  const [format, resize] = useState(0),
    [col, column] = useState(5),
    [row, line] = useState(0);
  const [unit, pick] = useState(0);
  const [w, h] = [
    [8, 6],
    [12, 6],
    [6, 8],
  ][format];
  const size = Math.min(396 / w, 208 / h);
  const cx = 224,
    cy = 132;
  const x0 = cx - (w * size) / 2,
    y0 = cy - (h * size) / 2;
  const x = x0 + (col + 0.5) * size,
    y = y0 + (row + 0.5) * size;
  const divisor = unit ? w : h;
  const dx = (col + 0.5 - w / 2) / divisor,
    dy = (h / 2 - row - 0.5) / h;
  const project = (e: PointerEvent<SVGSVGElement>) => {
    const p = cursor(e);
    column(clamp(Math.floor((p.x - x0) / size), w - 1));
    line(clamp(Math.floor((p.y - y0) / size), h - 1));
  };
  return (
    <Lab
      title="One pixel in the tank"
      reset={() => {
        resize(0);
        column(5);
        line(0);
        pick(0);
      }}
      result={`Centre (${col + 0.5}, ${row + 0.5}) → (${dx.toFixed(3)}, ${dy.toFixed(3)}). ${unit && h !== w ? 'Different units stretch the circle ' + (w > h ? 'sideways.' : 'vertically.') : 'The radius is the same number of pixels in both directions.'}`}
    >
      <Choices
        label="Canvas size"
        options={['8 × 6', '12 × 6', '6 × 8']}
        current={format}
        select={(i) => {
          resize(i);
          column(Math.min(col, [7, 11, 5][i]));
          line(Math.min(row, i === 2 ? 7 : 5));
        }}
      />
      <svg
        className="motion-panel water-probe"
        viewBox="0 0 448 264"
        role="img"
        aria-label={
          'Image with pixel ' + col + ', ' + row + ' selected. Use the column and row controls to move.'
        }
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          project(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) project(e);
        }}
      >
        <rect width={448} height={264} fill={dark} />
        {series(w * h).map((i) => {
          const c = i % w,
            r = Math.floor(i / w);
          const d = Math.abs(Math.hypot((c + 0.5 - w / 2) / divisor, (h / 2 - r - 0.5) / h) - 0.3);
          return (
            <rect
              key={i}
              x={x0 + size * c + 1}
              y={y0 + size * r + 1}
              width={size - 2}
              height={size - 2}
              rx={2}
              fill={mint}
              opacity={0.086 + 0.7 * Math.exp(-165 * d * d)}
            />
          );
        })}
        <ellipse
          cx={cx}
          cy={cy}
          rx={0.3 * divisor * size}
          ry={0.3 * h * size}
          fill="none"
          stroke={mint}
          strokeWidth={1.6}
        />
        <path d={`M${cx} ${y0}v${h * size} M${x0} ${cy}h${size * w}`} stroke={paper} strokeDasharray="4 4" />
        <path d={`M${cx} ${cy}H${x}V${y}`} fill="none" stroke={amber} strokeWidth={2} />
        <rect
          x={x - size / 2 + 1}
          y={y - size / 2 + 1}
          width={size - 2}
          height={size - 2}
          stroke={amber}
          fill="#ffc68122"
          strokeWidth="2.3"
          rx="3"
        />
        <circle cx={x} cy={y} r={4} fill={amber} />
        <g fill={paper} textAnchor="middle" style={mono}>
          {series(w).map((i) => (
            <text key={i} x={x0 + (i + 0.5) * size} y={y0 - 8} fill={i === col ? amber : paper}>
              {i}
            </text>
          ))}
          {series(h).map((i) => (
            <text key={i} y={y0 + (i + 0.5) * size + 5} x={x0 - 12} fill={i === row ? amber : paper}>
              {i}
            </text>
          ))}
        </g>
      </svg>
      <Range label="Column" value={col} onChange={column} max={w - 1} />
      <Range label="Row" value={row} onChange={line} max={h - 1} />
      <Choices label="Units" options={['Both ÷ height', 'Each ÷ its side']} current={unit} select={pick} />
    </Lab>
  );
}

export function ProgramPair() {
  const [state, change] = useState(0);
  const rows = [
    ['Vertex', 'compiled', true],
    ['Fragment', state === 1 ? 'syntax error' : 'compiled', state !== 1],
    ['Link', state === 0 ? 'linked' : state === 1 ? 'skipped' : 'type error', state === 0],
    ['Screen', state === 0 ? 'drawn' : 'no draw', state === 0],
  ] as const;
  return (
    <Lab
      title="Cover the screen"
      reset={() => change(0)}
      result={
        [
          'The diagonal joins (−1, 3) and (3, −1). Every point on it has x + y = 2. That includes the top right corner (1, 1).',
          'The fragment source is missing a closing bracket. Compilation fails before we can try the two shaders together.',
          'The vertex shader offers a vec2. The fragment shader expects a vec3 by the same name. They compile separately, then fail to link.',
        ][state]
      }
    >
      <svg
        className="motion-panel"
        viewBox="0 0 464 252"
        role="img"
        aria-label="The triangle extends twice the width and height of the visible square"
      >
        <rect width={464} height={252} fill={dark} />
        <g transform="translate(25 216)">
          <path
            d="M0 0V-184L184 0Z"
            fill="#66c3e61f"
            stroke="#87bce8"
            strokeWidth="2"
            strokeLinejoin="round"
          />
          <path d="M0 -92H184 M92 -184V0" stroke={axis} fill="none" strokeDasharray="4 4" />
          <rect
            y="-92"
            width="92"
            height="92"
            stroke={paper}
            strokeWidth={2}
            fill={state ? '#162133' : mint}
          />
          <text x="46" y="-41" textAnchor="middle" style={mono} fill={state ? paper : dark}>
            Screen
          </text>
          <g fill={paper} style={mono}>
            <text y="-196" x="-9">
              −1, 3
            </text>
            <text y="22" x="-9">
              −1, −1
            </text>
            <text y="22" x="147">
              3, −1
            </text>
            <text y="-101" x="106" fill={amber}>
              1, 1
            </text>
          </g>
          {[
            [0, 0],
            [0, -184],
            [184, 0],
            [92, -92],
          ].map(([x, y], i) => (
            <circle key={i} cx={x} cy={y} r="4.5" fill={i === 3 ? amber : paper} />
          ))}
        </g>
        {rows.map(([label, status, ok], i) => (
          <g key={i} transform={`translate(232 ${25 + 52 * i})`} style={mono}>
            <rect width="219" height="44" rx={7} fill={ok ? '#133343' : '#2c2830'} />
            <text x={12} y={28} fill={paper}>
              {label}
            </text>
            <text x={207} y={28} textAnchor="end" fill={ok ? mint : amber}>
              {status}
            </text>
          </g>
        ))}
      </svg>
      <Choices
        label="Pair of sources"
        options={['Valid pair', 'Bad syntax', 'Types disagree']}
        current={state}
        select={change}
      />
    </Lab>
  );
}

// A small vector sketch of the same motion. It stays available on devices
// that cannot start the WebGL drills. Rendering begins only on interaction.
function Bell({ time: t, heat, delay = 0 }: { time: number; heat: number; delay?: number }) {
  const id = useId();
  const clock = t + delay;
  const pulse = (0.5 + 0.5 * Math.sin(2.2 * clock)) ** 2;
  const hue = 190 + heat * 121 + delay * 15;
  const colour = 'hsl(' + hue + ' 98% 70%)',
    edge = 'hsl(' + (hue + 22) + ' 94% 62%)';
  const w = 1.06 - 0.15 * pulse;
  return (
    <g
      transform={`translate(${9 * Math.sin(clock * 0.78)} ${6 * Math.cos(clock * 0.61) - pulse * 11}) rotate(${12 + 6 * Math.sin(0.73 * clock)})`}
    >
      <defs>
        <radialGradient id={id + 'glow'}>
          <stop stopColor={colour} stopOpacity={0.46} />
          <stop offset={1} stopColor={edge} stopOpacity={0} />
        </radialGradient>
        <radialGradient id={id + 'glass'} cy="90%" r=".8">
          <stop stopColor={colour} />
          <stop offset={0.38} stopColor={edge} stopOpacity={0.38} />
          <stop offset={0.83} stopColor={colour} stopOpacity={0.22} />
          <stop offset={1} stopColor={colour} stopOpacity={0.9} />
        </radialGradient>
        <linearGradient id={id + 'ribbon'} x2={0} y2={1}>
          <stop stopColor={colour} />
          <stop offset={0.6} stopColor={edge} stopOpacity={0.72} />
          <stop offset={1} stopColor={colour} stopOpacity={0} />
        </linearGradient>
      </defs>
      <circle r={115} fill={'url(#' + id + 'glow)'} />
      {series(21).map((i) => {
        const distance = 50 + 109 * Math.abs(Math.sin(i * 5.44 + 2.71));
        const curve = series(37).map((j) => {
          const f = j / 36;
          const x =
            (i - 10) * 4.4 * w * (1 - f * 0.55) +
            f * (17 * Math.sin(f * 7 - clock * 1.3 + i / 7) + 7 * Math.sin(f * 14 - clock * 1.7 + i * 0.59));
          return x + ',' + (distance * f - 6);
        });
        return (
          <polyline
            key={i}
            points={curve.join(' ')}
            stroke={'url(#' + id + 'ribbon)'}
            strokeWidth={i % 5 === 2 ? 3.8 : 1.2}
            opacity={i % 2 ? 0.68 : 1}
            fill="none"
          />
        );
      })}
      <g transform={`scale(${w} ${0.97 + 0.22 * pulse})`} stroke={colour}>
        <path d="M-50 0 A50 44 0 0 1 50 0 Q0 14 -50 0Z" fill={'url(#' + id + 'glass)'} strokeWidth={2} />
        {series(9).map((i) => (
          <path
            key={i}
            d={`M0 -44 Q${(i - 4) * 13} -35 ${(i - 4) * 11} 0`}
            stroke="#f0f8ff"
            opacity={0.55}
            fill="none"
          />
        ))}
        <ellipse rx={49} ry={4.5} fill={colour} stroke="#fff" strokeWidth={1.7} />
        <path
          d="M-41 -16 Q-35 -32 -15 -37"
          stroke="#e3f5ff"
          strokeWidth={3}
          fill="none"
          strokeLinecap="round"
        />
        {series(9).map((i) => (
          <circle
            key={i}
            cx={Math.cos(i * 1.3) * 31}
            cy={-9 - i * 2.05}
            r={1.1 + (i % 3) * 0.3}
            fill="white"
            stroke="none"
          />
        ))}
      </g>
    </g>
  );
}

export function UniformLight() {
  const [heat, set] = useState(20),
    [ms, seek] = useState(1210),
    [still, freeze] = useState(false);
  const t = still ? 0 : ms / 1000;
  const id = useId();
  return (
    <Lab
      title="Two independent uniforms"
      reset={() => {
        set(20);
        seek(1210);
        freeze(false);
      }}
      result={`uTime = ${t.toFixed(2)} s · uHeat = ${(heat / 100).toFixed(2)}. ${still ? 'Even while the game clock advances, we always send zero to this shader.' : 'Scrub time and look for the widest point of the bell. Then change only Heat.'}`}
    >
      <svg
        className="motion-panel"
        viewBox="0 0 460 236"
        role="img"
        aria-label="A swimming bell with controls for motion and light"
      >
        <defs>
          <linearGradient id={id} x2="0" y2="1">
            <stop stopColor="#147b9b" />
            <stop offset=".36" stopColor="#0c3257" />
            <stop offset="1" stopColor="#040c23" />
          </linearGradient>
        </defs>
        <rect width="460" height="236" fill={'url(#' + id + ')'} />
        {series(60).map((i) => (
          <circle
            key={i}
            cx={((i * 113) % 456) + 2}
            cy={236 - ((i * 127 + t * 8) % 236)}
            r={0.5 + (i % 3) * 0.42}
            fill="#c2ffff"
            opacity={0.22 + 0.3 * (i % 3)}
          />
        ))}
        <g transform="translate(84 75) scale(.48)" opacity=".59">
          <Bell time={t} heat={heat / 100} delay={4} />
        </g>
        <g transform="translate(380 146) scale(.53)" opacity=".71">
          <Bell time={t} heat={heat / 100} delay={2} />
        </g>
        <g transform="translate(243 81) scale(1.11)">
          <Bell time={t} heat={heat / 100} />
        </g>
      </svg>
      <Range label="Heat" value={heat} onChange={set} max={100} readout={(heat / 100).toFixed(2)} />
      <Timeline now={ms} at={seek} length={9000} step={10} />
      <label className="lab-check">
        <input type="checkbox" checked={still} onChange={(e) => freeze(e.target.checked)} /> Hold uTime at
        zero
      </label>
    </Lab>
  );
}

const channels = ['#ff87ae', '#73efaf', '#7bbcff'];
function wave(x: number, seconds: number, heat: number, layer: number) {
  return (
    0.6 +
    layer * 0.08 +
    0.12 * Math.sin(7 * x + seconds + layer) +
    0.045 * Math.sin(21 * x - 1.6 * seconds) -
    0.16 * heat
  );
}
const digits = (v: number) => v.toFixed(3);

export function PackWaves() {
  const [samples, change] = useState(8),
    [probe, select] = useState(3),
    [ms, seek] = useState(300);
  const [h, setHeat] = useState(44);
  const read = (at: number, channel: number) => wave(at, ms / 1000, h / 100, channel);
  const position = (i: number) => (i + 0.5) / samples;
  const byte = (i: number, channel: number) => Math.round(255 * clamp(read(position(i), channel)));
  const pos = position(probe);
  const values = [byte(probe, 0), byte(probe, 1), byte(probe, 2), 255];
  const toX = (u: number) => 25 + u * 408;
  const toY = (unit: number) => 155 - unit * 136;
  const pick = (e: PointerEvent<SVGSVGElement>) =>
    select(clamp(Math.floor((samples * (cursor(e).x - 25)) / 408), samples - 1));
  return (
    <Lab
      title="A wave in four bytes"
      result={`Sample ${probe} is centred at ${digits(pos)}. The red wave is ${digits(read(pos, 0))}, so byte ${4 * probe} holds ${values[0]}. The whole row needs ${4 * samples} bytes.`}
      reset={() => {
        change(8);
        select(3);
        seek(300);
        setHeat(44);
      }}
    >
      <svg
        className="motion-panel water-probe"
        viewBox="0 0 458 250"
        role="img"
        aria-label="Three waves with selected sample values and addresses"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          pick(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) pick(e);
        }}
      >
        <rect width={458} height={250} fill={dark} />
        <g fill={paper} style={mono}>
          {[0, 1].map((v) => (
            <g key={v}>
              <text x={7} y={toY(v) + 5}>
                {v}
              </text>
              <path d={`M25 ${toY(v)}h408`} stroke={axis} />
            </g>
          ))}
          <rect x={toX(probe / samples)} y={19} width={408 / samples} height={136} fill="#ffffff13" />
          {channels.map((tint, c) => (
            <g key={c}>
              <polyline
                points={series(123)
                  .map((i) => toX(i / 122) + ',' + toY(read(i / 122, c)))
                  .join(' ')}
                stroke={tint}
                opacity=".62"
                strokeWidth={1.5}
                fill="none"
              />
              {series(samples).map((i) => (
                <circle
                  key={i}
                  cx={toX(position(i))}
                  cy={toY(byte(i, c) / 255)}
                  r={probe === i ? 5 : Math.min(3.5, 102 / samples)}
                  fill={tint}
                  stroke={probe === i ? '#fff' : dark}
                />
              ))}
            </g>
          ))}
          <line x1={toX(pos)} x2={toX(pos)} y1={19} y2={164} stroke={paper} strokeDasharray="3 4" />
          {values.map((v, i) => (
            <g key={i} transform={`translate(${25 + i * 104} 171)`} textAnchor="middle">
              <rect width="96" height="40" fill={channels[i] ?? paper} rx="6" />
              <text x="48" y="25" fill={dark} fontWeight={700}>
                {'RGBA'[i]} {v}
              </text>
              <text x="48" y="61">
                [{probe * 4 + i}]
              </text>
            </g>
          ))}
        </g>
      </svg>
      <Range
        label="Samples"
        min={2}
        max={32}
        value={samples}
        onChange={(n) => {
          select(Math.floor(pos * n));
          change(n);
        }}
      />
      <Range label="Probe" max={samples - 1} value={probe} onChange={select} />
      <Range label="Heat" max={100} value={h} onChange={setHeat} readout={(h / 100).toFixed(2)} />
      <Timeline now={ms} at={seek} length={7000} step={10} />
    </Lab>
  );
}

export function FilterWaves() {
  const [u, select] = useState(0.175),
    [mode, change] = useState(1),
    [wrap, setWrap] = useState(0);
  const bytes = [20, 80, 40, 10];
  const count = bytes.length;
  const index = (i: number) => (wrap ? (i + count) % count : clamp(i, count - 1));
  const at = (x: number, linear = mode) => {
    const address = x * count - 0.5,
      lo = Math.floor(address);
    const left = index(lo),
      right = index(lo + 1);
    const weight = linear ? address - lo : Number(address - lo >= 0.5);
    return { address, left, right, weight, value: bytes[left] * (1 - weight) + bytes[right] * weight };
  };
  const { address, left, right, weight, value } = at(u);
  const x = (t: number) => 29 + 402 * t,
    y = (v: number) => 169 - 1.66 * v;
  const xy = (t: number, v: number) => x(t) + ',' + y(v);
  const move = (e: PointerEvent<SVGSVGElement>) =>
    select(Math.round(clamp((cursor(e).x - 29) / 402) * 1000) / 1000);
  return (
    <Lab
      title="Between two samples"
      reset={() => {
        select(0.175);
        change(1);
        setWrap(0);
      }}
      result={`Address ${digits(address)}. ${mode ? `${bytes[left]} × ${digits(1 - weight)} + ${bytes[right]} × ${digits(weight)} = ${digits(value)}.` : `Nearest picks sample ${weight ? right : left} and returns ${value}.`}${left === right ? ' Both neighbours clamp to one edge.' : ''}`}
    >
      <svg
        className="motion-panel water-probe"
        viewBox="0 0 460 217"
        role="img"
        aria-label="Three segments between four sample centres. Drag the probe or use the u slider."
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          move(e);
        }}
        onPointerMove={(e) => {
          if (e.currentTarget.hasPointerCapture(e.pointerId)) move(e);
        }}
      >
        <rect width={460} height={217} fill={dark} />
        <path d="M29 16V169H431V16" stroke={axis} fill="none" />
        {[0, 1].map((linear) => {
          const path = linear
            ? [0, 0.125, 0.375, 0.625, 0.875, 1].map((f) => xy(f, at(f, linear).value))
            : bytes.flatMap((v, i) => [xy(i / count, v), xy((i + 1) / count, v)]);
          return (
            <polyline
              key={linear}
              points={path.join(' ')}
              stroke={linear === mode ? mint : axis}
              fill="none"
              strokeWidth={linear === mode ? 3 : 1.45}
              strokeDasharray={linear === mode ? undefined : '5 4'}
            />
          );
        })}
        {bytes.map((v, i) => {
          const t = (i + 0.5) / count;
          return (
            <g key={i} transform={'translate(' + x(t) + ' 0)'} textAnchor="middle" style={mono}>
              <line y1={y(v)} y2={169} stroke={axis} strokeDasharray="4 4" />
              <circle cy={y(v)} r={5} fill={paper} />
              <text y={y(v) - 12} fill={paper}>
                {v}
              </text>
              <text y={194} fill={paper}>
                {digits(t)}
              </text>
            </g>
          );
        })}
        <path d={`M${x(u)} 14V169`} stroke={amber} strokeWidth={2} />
        <circle cx={x(u)} cy={y(value)} r="7" fill={amber} stroke={dark} strokeWidth={2} />
      </svg>
      <Range label="Probe u" value={u} max={1} step={0.001} onChange={select} readout={digits(u)} />
      <div className="lab-actions">
        <button type="button" className="btn small" onClick={() => select(0)}>
          Left edge
        </button>
        <button type="button" className="btn small" onClick={() => select(0.25)}>
          Halfway · 0.25
        </button>
        <button type="button" className="btn small" onClick={() => select(1)}>
          Right edge
        </button>
      </div>
      <Choices options={['Nearest', 'Linear']} current={mode} select={change} label="Filter" />
      <Choices options={['Clamp to edge', 'Repeat']} current={wrap} select={setWrap} label="Wrap" />
    </Lab>
  );
}

export function Resurface() {
  const [generation, build] = useState(1),
    [count, drop] = useState(0),
    [lost, lose] = useState(false);
  const score = count * 40;
  const message = lost
    ? 'Canvas 2D is drawing. The texture is gone.'
    : `WebGL is drawing with texture ${generation}.`;
  const blocks = ['#60e3fc', '#ff769e', '#a699ff', '#ffcf62', '#64e7ba'];
  return (
    <Lab
      title="Lose a device mid-game"
      reset={() => {
        build(1);
        drop(0);
        lose(false);
      }}
      result={`${count} ${count === 1 ? 'drop' : 'drops'} · ${score} points. ${message} ${lost ? 'What can a restoration change?' : 'Each drop adds 40 points.'}`}
    >
      <svg
        className="motion-panel"
        viewBox="0 0 444 218"
        role="img"
        aria-label={`${score} points. ${message}`}
      >
        <rect width="444" height="218" fill={lost ? '#192438' : '#0a2d49'} />
        <g transform="translate(254 79) scale(.98)" opacity={lost ? 0.34 : 1}>
          <Bell heat={lost ? 0.06 : 0.63} time={count * 0.5} />
        </g>
        <rect x={17} y={15} width={105} height={188} rx={5} fill={dark} stroke={axis} />
        {series(count % 10).map((i) => (
          <g key={i} transform={`translate(22 ${182 - 17 * i})`}>
            {series(4).map((j) => (
              <rect key={j} x={(j + (i % 3)) * 16} y={0} width={15} height={15} fill={blocks[i % 5]} rx="2" />
            ))}
          </g>
        ))}
        {series(4).map((j) => (
          <rect
            key={j}
            x={22 + (j + (count % 3)) * 16}
            y={27}
            width={15}
            height={15}
            fill={blocks[count % 5]}
            rx="2"
          />
        ))}
        <g style={mono} textAnchor="end">
          {[
            ['Score', String(score)],
            ['Surface', lost ? 'Canvas 2D' : 'WebGL 2'],
            ['Texture', lost ? 'Missing' : '#' + generation],
          ].map(([label, value], i) => (
            <g key={i} transform={`translate(426 ${36 + 61 * i})`}>
              <text fill={paper}>{label}</text>
              <text fontSize={20} fontWeight={700} y={24} fill={lost && i ? amber : mint}>
                {value}
              </text>
            </g>
          ))}
        </g>
      </svg>
      <div className="lab-actions">
        <button type="button" className="btn primary small" onClick={() => drop(count + 1)}>
          Drop · +40
        </button>
        <button type="button" className="btn small" disabled={lost} onClick={() => lose(true)}>
          Lose context
        </button>
        <button
          type="button"
          className="btn small"
          disabled={!lost}
          onClick={() => {
            build(generation + 1);
            lose(false);
          }}
        >
          Restore
        </button>
      </div>
    </Lab>
  );
}
