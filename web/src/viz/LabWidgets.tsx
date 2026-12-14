import { PIECE_COLORS } from './GridViz';
import { figures } from './SpatialLabs';

export function Chip({ piece, dim = false }: { piece: string; dim?: boolean }) {
  const rows = figures[piece]?.filter((row) => /[^.]/.test(row)) ?? [];
  const width = rows[0]?.length ?? 4;
  return (
    <svg
      className="lab-chip"
      viewBox="-1 -1 50 28"
      role="img"
      aria-label={piece || 'Empty'}
      opacity={dim ? 0.42 : 1}
    >
      {rows.map((line, y) =>
        [...line].map(
          (letter, x) =>
            letter !== '.' && (
              <rect
                key={x + ',' + y}
                x={x * 12 + (4 - width) * 6}
                y={y * 12 + (2 - rows.length) * 6 + 1}
                rx="2.2"
                width="11"
                height="11"
                fill={PIECE_COLORS[letter]}
              />
            ),
        ),
      )}
    </svg>
  );
}
export function Range({
  value,
  onChange,
  label,
  min = 0,
  max,
  step = 1,
  unit = '',
  readout,
}: {
  value: number;
  onChange: (n: number) => void;
  label: string;
  min?: number;
  max: number;
  step?: number;
  unit?: string;
  readout?: string;
}) {
  return (
    <label className="range-lab">
      <span>{label}</span>
      <input
        type="range"
        aria-label={label}
        aria-valuetext={readout ?? value + unit}
        min={min}
        max={max}
        step={step}
        value={value}
        onChange={(e) => onChange(Number(e.currentTarget.value))}
      />
      <b>{readout ?? value + unit}</b>
    </label>
  );
}

export function Choices({
  options,
  current,
  select,
  label,
}: {
  options: string[];
  current: number;
  select: (index: number) => void;
  label?: string;
}) {
  return (
    <div className="lab-actions" role="group" aria-label={label}>
      {options.map((option, i) => (
        <button
          key={option}
          type="button"
          className="btn small"
          aria-pressed={i === current}
          onClick={() => select(i)}
        >
          {option}
        </button>
      ))}
    </div>
  );
}
export function Steps({
  at,
  max,
  seek,
  label = 'Next',
}: {
  at: number;
  max: number;
  seek: (n: number) => void;
  label?: string;
}) {
  return (
    <div className="lab-actions">
      <button className="btn small" type="button" disabled={!at} onClick={() => seek(at - 1)}>
        Back
      </button>
      <button className="btn primary small" type="button" disabled={at >= max} onClick={() => seek(at + 1)}>
        {label}
      </button>
      <span className="lab-count">
        {at} / {max}
      </span>
    </div>
  );
}
