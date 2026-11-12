import { Stepper, useStepper, VizFrame } from './Stepper';
import { InlineMd } from './InlineMd';

/**
 * A grid of cells, for anything that lives on the game board: indexes, pixels, piece shapes.
 *
 * ```viz-grid
 * {
 *   title: 'grid[row][col]',
 *   labels: 'index',            // 'index' (0, 1, 2…), 'px' (0, 30, 60…) or leave out
 *   rows: ['....', '.T..'],     // '.' empty, a piece letter (I O T S Z J L) for its colour, '#' grey
 *   steps: [{ caption: '…', rows: [...], mark: [[1, 1]], box: [0, 0, 3] }],
 * }
 * ```
 * `mark` outlines cells as [row, col]. `box` draws a dashed square as [row, col, size] (or
 * [row, col, width, height]). `boards` shows several small grids side by side instead of one.
 */
export interface GridSpec {
  title?: string;
  size?: number;
  unit?: number;
  labels?: 'index' | 'px';
  rows?: string[];
  mark?: [number, number][];
  box?: number[];
  boards?: { title?: string; rows: string[]; mark?: [number, number][]; box?: number[]; note?: string }[];
  steps?: { caption: string; rows?: string[]; mark?: [number, number][]; box?: number[] }[];
}

export const PIECE_COLORS: Record<string, string> = {
  I: '#f2a65a',
  O: '#7bd389',
  T: '#5aa9e6',
  S: '#f06c9b',
  Z: '#b388eb',
  J: '#f7d06b',
  L: '#4fd1c5',
  '#': '#7d879c',
};
const BOARD = '#141a26';
const EMPTY = '#1c2433';

function Board({
  rows,
  mark = [],
  box,
  size,
  labels,
  unit,
  x,
  y,
}: {
  rows: string[];
  mark?: [number, number][];
  box?: number[];
  size: number;
  labels?: 'index' | 'px';
  unit: number;
  x: number;
  y: number;
}) {
  const cols = Math.max(...rows.map((r) => r.length));
  const pad = labels ? (labels === 'px' ? 30 : 18) : 0;
  const text = (n: number) => (labels === 'px' ? n * unit : n);
  return (
    <g transform={`translate(${x + pad}, ${y + pad})`}>
      <rect x={-3} y={-3} width={cols * size + 6} height={rows.length * size + 6} rx={6} fill={BOARD} />
      {rows.map((line, r) =>
        Array.from({ length: cols }, (_, c) => {
          const color = PIECE_COLORS[line[c] ?? '.'];
          return (
            <rect
              key={`${r}-${c}`}
              x={c * size + 1}
              y={r * size + 1}
              width={size - 2}
              height={size - 2}
              rx={3}
              fill={color ?? EMPTY}
              style={{ transition: 'fill .25s' }}
            />
          );
        }),
      )}
      {box && (
        <rect
          x={box[1] * size}
          y={box[0] * size}
          width={box[2] * size}
          height={(box[3] ?? box[2]) * size}
          fill="none"
          stroke="#e8ecf5"
          strokeWidth={1.5}
          strokeDasharray="5 4"
          rx={3}
        />
      )}
      {mark.map(([r, c], i) => (
        <rect
          key={i}
          x={c * size + 1}
          y={r * size + 1}
          width={size - 2}
          height={size - 2}
          rx={3}
          fill="none"
          stroke="var(--forge)"
          strokeWidth={2.5}
        />
      ))}
      {labels &&
        Array.from({ length: cols }, (_, c) => (
          <text
            key={'c' + c}
            x={labels === 'px' ? c * size : c * size + size / 2}
            y={-8}
            textAnchor="middle"
            fontSize={labels === 'px' ? 9.5 : 11}
            className="mono"
            fill="var(--text-dim)"
          >
            {text(c)}
          </text>
        ))}
      {labels &&
        rows.map((_, r) => (
          <text
            key={'r' + r}
            x={-8}
            y={labels === 'px' ? r * size + 3.5 : r * size + size / 2 + 4}
            textAnchor="end"
            fontSize={labels === 'px' ? 9.5 : 11}
            className="mono"
            fill="var(--text-dim)"
          >
            {text(r)}
          </text>
        ))}
    </g>
  );
}

export function GridViz({ spec }: { spec: GridSpec }) {
  const steps = spec.steps ?? [];
  const s = useStepper(Math.max(1, steps.length));
  const size = spec.size ?? 26;
  const unit = spec.unit ?? 30;
  const pad = spec.labels ? (spec.labels === 'px' ? 30 : 18) : 0;

  if (spec.boards) {
    const gap = 22;
    let x = 4;
    const placed = spec.boards.map((b) => {
      const board = Math.max(...b.rows.map((r) => r.length)) * size + pad;
      // A slot is as wide as its widest part, and the board sits in the middle of it.
      const w = Math.max(board, (b.note?.length ?? 0) * 6.8, (b.title?.length ?? 0) * 7.6);
      const at = x;
      x += w + gap;
      return { ...b, x: at, w, inset: (w - board) / 2 };
    });
    const tall = Math.max(...spec.boards.map((b) => b.rows.length)) * size + pad;
    const hasNote = spec.boards.some((b) => b.note);
    return (
      <VizFrame title={spec.title}>
        <svg viewBox={`0 0 ${x - gap + 4} ${tall + 30 + (hasNote ? 18 : 0)}`} style={{ maxHeight: 300, maxWidth: (x - gap + 4) * 1.5, margin: '0 auto' }}>
          {placed.map((b, i) => (
            <g key={i}>
              <text x={b.x + b.w / 2 + pad / 2} y={14} textAnchor="middle" fontSize="12" fontWeight="600" fill="var(--text)">
                {b.title}
              </text>
              <Board rows={b.rows} mark={b.mark} box={b.box} size={size} labels={spec.labels} unit={unit} x={b.x + b.inset} y={24} />
              {b.note && (
                <text x={b.x + b.w / 2 + pad / 2} y={tall + 42} textAnchor="middle" fontSize="11" fill="var(--text-dim)" className="mono">
                  {b.note}
                </text>
              )}
            </g>
          ))}
        </svg>
      </VizFrame>
    );
  }

  const step = steps[s.step];
  const rows = step?.rows ?? spec.rows ?? [];
  const cols = Math.max(1, ...rows.map((r) => r.length));
  const W = cols * size + pad + 8;
  const H = rows.length * size + pad + 8;
  return (
    <VizFrame title={spec.title} s={steps.length ? s : undefined}>
      <svg viewBox={`0 0 ${W} ${H}`} style={{ maxHeight: 420, maxWidth: W * 1.5, margin: '0 auto' }}>
        <Board
          rows={rows}
          mark={step?.mark ?? spec.mark}
          box={step?.box ?? spec.box}
          size={size}
          labels={spec.labels}
          unit={unit}
          x={4}
          y={4}
        />
      </svg>
      {steps.length > 0 && <Stepper s={s} caption={<InlineMd text={step.caption} />} />}
    </VizFrame>
  );
}
