import { Stepper, useStepper, VizFrame } from './Stepper';
import { InlineMd } from './InlineMd';
import { useState } from 'react';
import { Lab } from './Lab';
import { Choices, Range } from './LabWidgets';

/**
 * Frame times filling a timer, and the timer paying out fixed steps.
 *
 * ```viz accumulator
 * { interval: 500, frames: [180, 220, 150, 1200] }
 * ```
 */
export function AccumulatorViz({
  spec,
}: {
  spec: { title?: string; interval?: number; frames?: number[]; rows?: number };
}) {
  const [interval, setIntervalMs] = useState(spec.interval ?? 500);
  const [rule, choose] = useState(0);
  const frames = spec.frames ?? [180, 220, 150, 260, 1200];
  const rows = spec.rows ?? 8;
  const s = useStepper(frames.length + 1);

  // The state after each frame, worked out the same way the game does it.
  const states = [{ before: 0, dt: 0, sum: 0, drops: 0, timer: 0, row: 0 }];
  for (const dt of frames) {
    const last = states[states.length - 1];
    const sum = last.timer + dt;
    const due = Math.floor(sum / interval);
    const drops = rule === 2 ? Math.min(1, due) : due;
    const timer = rule === 1 && drops ? 0 : sum - drops * interval;
    states.push({ before: last.timer, dt, sum, drops, timer, row: last.row + drops });
  }
  const now = states[s.step];

  const W = 560;
  const barX = 20;
  const barW = 400;
  const scale = barW / Math.max(interval * 3, ...states.map((frame) => frame.sum));
  const elapsed = frames.slice(0, s.step).reduce((a, b) => a + b, 0);
  const lost = elapsed - now.row * interval - now.timer;
  const due = Math.floor(now.timer / interval);
  const result =
    `Frame ${s.step} · ${elapsed} ms elapsed · ${now.row} rows dropped · ${now.timer} ms left. ` +
    (lost > 0
      ? lost + ' ms have gone missing.'
      : due
        ? due + ' more drops due now.'
        : 'All the time is accounted for.');
  const colX = 478;
  const cell = 15;
  const caption =
    s.step === 0
      ? `The timer starts empty. A drop costs **${interval} ms**.`
      : now.drops === 0
        ? `This frame took **${now.dt} ms**. \`${now.before} + ${now.dt} = ${now.sum}\`, still under ${interval}, so nothing moves.`
        : `This frame took **${now.dt} ms**. \`${now.before} + ${now.dt} = ${now.sum}\`. We take **${now.drops} drop${now.drops > 1 ? 's' : ''}**, and **${now.timer} ms** stays in the timer.`;

  return (
    <Lab
      title={spec.title ?? 'The drop timer, frame by frame'}
      reset={() => {
        s.set(0);
        choose(0);
        setIntervalMs(spec.interval ?? 500);
      }}
      result={result}
    >
      <Choices options={['Subtract', 'Reset to zero', 'One drop at most']} current={rule} select={choose} />
      <VizFrame s={s}>
        <svg viewBox={`0 0 ${W} 150`} style={{ maxHeight: 220 }}>
          <text x={barX} y={18} fontSize="12" fill="var(--text-dim)">
            dropTimer after adding this frame's dt
          </text>
          <rect x={barX} y={30} width={barW} height={34} rx={6} fill="var(--bg-sunk)" stroke="var(--line)" />
          <rect
            x={barX}
            y={30}
            width={Math.min(barW, now.before * scale)}
            height={34}
            rx={6}
            fill="#5aa9e6"
            style={{ transition: 'width .3s' }}
          />
          <rect
            x={barX + Math.min(barW, now.before * scale)}
            y={30}
            width={Math.max(0, Math.min(barW, now.sum * scale) - Math.min(barW, now.before * scale))}
            height={34}
            fill="#f2a65a"
            style={{ transition: 'all .3s' }}
          />
          {Array.from({ length: Math.floor(barW / (interval * scale)) }, (_, i) => i + 1).map((n) => (
            <g key={n}>
              <line
                x1={barX + n * interval * scale}
                y1={24}
                x2={barX + n * interval * scale}
                y2={70}
                stroke="var(--text)"
                strokeWidth={1.5}
                strokeDasharray="4 3"
              />
              <text
                x={barX + n * interval * scale}
                y={84}
                textAnchor="middle"
                fontSize="11"
                className="mono"
                fill="var(--text-dim)"
              >
                {n * interval} ms
              </text>
            </g>
          ))}
          <g fontSize="11.5" fill="var(--text-dim)">
            <rect x={barX} y={104} width={11} height={11} rx={2} fill="#5aa9e6" />
            <text x={barX + 17} y={114}>
              left over from earlier frames
            </text>
            <rect x={barX + 190} y={104} width={11} height={11} rx={2} fill="#f2a65a" />
            <text x={barX + 207} y={114}>
              this frame's dt
            </text>
            <text x={barX} y={138} className="mono" fill="var(--text)">
              {s.step === 0
                ? 'dropTimer = 0'
                : `dropTimer = ${now.sum}  →  ${now.drops} drop${now.drops === 1 ? '' : 's'}  →  dropTimer = ${now.timer}`}
            </text>
          </g>
          <text x={colX + cell / 2} y={18} textAnchor="middle" fontSize="11" fill="var(--text-dim)">
            row {now.row}
          </text>
          <rect x={colX - 3} y={24} width={cell + 6} height={rows * cell + 6} rx={4} fill="#141a26" />
          {Array.from({ length: rows }, (_, r) => (
            <rect
              key={r}
              x={colX + 1}
              y={27 + r * cell + 1}
              width={cell - 2}
              height={cell - 2}
              rx={2}
              fill={r === Math.min(rows - 1, now.row) ? '#5aa9e6' : '#1c2433'}
              style={{ transition: 'fill .25s' }}
            />
          ))}
        </svg>
        <Stepper s={s} caption={<InlineMd text={caption} />} />
      </VizFrame>
      <Range
        label="One row"
        value={interval}
        min={250}
        max={750}
        step={50}
        onChange={setIntervalMs}
        unit=" ms"
      />
    </Lab>
  );
}
