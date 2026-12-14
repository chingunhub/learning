import { useRef, useState } from 'react';
import { GridProbe, ProbeLayer, type Point } from './GridProbe';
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
  theme?: 'vault';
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
  X: '#ff757c',
};
const BOARD = '#141a26';
const EMPTY = '#1c2433';
const VAULT_COLORS: Record<string, string> = {
  '#': '#526378',
  '@': '#ffac79',
  e: '#7edbd4',
  '$': '#e0b666',
  E: '#bce68c',
  a: '#8dd3df',
  A: '#8dd3df',
  b: '#c8a1ee',
  B: '#c8a1ee',
};

function Board({
  rows,
  theme,
  point,
  pick,
  mark = [],
  box,
  size,
  labels,
  unit,
  x,
  y,
}: {
  rows: string[];
  theme?: GridSpec['theme'];
  point?: Point;
  pick: (p: Point) => void;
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
          const color = (theme === 'vault' ? VAULT_COLORS : PIECE_COLORS)[line[c] ?? '.'];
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
      {rows.map((line, r) =>
        [...line].map((tile, c) =>
          (theme === 'vault' ? tile !== '#' && VAULT_COLORS[tile] : tile === 'X') ? (
            <text
              key={c + ',' + r}
              x={(c + 0.5) * size}
              y={(r + 0.52) * size}
              textAnchor="middle"
              dominantBaseline="central"
              fontSize={size * 0.6}
              fontWeight="bold"
              fill={BOARD}
            >
              {tile}
            </text>
          ) : null,
        ),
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
      <ProbeLayer rows={rows} pick={pick} point={point} size={size} pad={pad} />
    </g>
  );
}

export function GridViz({ spec, zoomable = false }: { spec: GridSpec; zoomable?: boolean }) {
  const dialog = useRef<HTMLDialogElement>(null);
  const [zoomed, setZoomed] = useState(false);
  function expand() {
    setZoomed(true);
    dialog.current?.showModal();
  }
  const steps = spec.steps ?? [];
  const s = useStepper(Math.max(1, steps.length));
  const size = spec.size ?? 26;
  const unit = spec.unit ?? 30;
  const pad = spec.labels ? (spec.labels === 'px' ? 30 : 18) : 0;

  const [point, setPoint] = useState<Point>();
  function pick(p?: Point) {
    setPoint(p);
    if (s.playing) s.set(s.step);
  }
  const probe = {
    point,
    pick,
    unit: spec.labels === 'px' ? unit : undefined,
    theme: spec.theme,
    palette: spec.theme === 'vault' ? VAULT_COLORS : PIECE_COLORS,
  };

  if (spec.boards) {
    return (
      <VizFrame title={spec.title}>
        <div className="diagram-boards">
          {spec.boards.map((b, i) => {
            const width = Math.max(...b.rows.map((r) => r.length)) * size + pad + 8;
            const height = b.rows.length * size + pad + 8;
            return (
              <figure key={i} style={{ flexBasis: Math.max(width, 108) }}>
                <strong>{b.title}</strong>
                <svg
                  viewBox={`0 0 ${width} ${height}`}
                  role="img"
                  aria-label={b.rows.join(', ')}
                  style={{ maxWidth: width * 1.4, maxHeight: 320 }}
                >
                  <Board
                    point={point}
                    pick={pick}
                    rows={b.rows}
                    mark={b.mark}
                    box={b.box}
                    size={size}
                    labels={spec.labels}
                    unit={unit}
                    theme={spec.theme}
                    x={4}
                    y={4}
                  />
                </svg>
                {b.note && <figcaption>{b.note}</figcaption>}
              </figure>
            );
          })}
        </div>
        <GridProbe frames={spec.boards} {...probe} />
      </VizFrame>
    );
  }

  const step = steps[s.step];
  const rows = step?.rows ?? spec.rows ?? [];
  const cols = Math.max(1, ...rows.map((r) => r.length));
  const W = cols * size + pad + 8;
  const H = rows.length * size + pad + 8;
  const drawing = (full: boolean) => (
    <VizFrame title={spec.title} s={steps.length ? s : undefined}>
      <svg
        role="img"
        aria-label={rows.join(', ')}
        viewBox={`0 0 ${W} ${H}`}
        style={{
          maxHeight: full ? 'min(72dvh,640px)' : 420,
          maxWidth: W * (full ? 3 : 1.5),
          margin: '0 auto',
        }}
      >
        <Board
          point={point}
          pick={pick}
          rows={rows}
          theme={spec.theme}
          mark={step?.mark ?? spec.mark}
          box={step?.box ?? spec.box}
          size={size}
          labels={spec.labels}
          unit={unit}
          x={4}
          y={4}
        />
      </svg>
      <GridProbe
        {...probe}
        expand={zoomable && !full ? expand : undefined}
        frames={steps.length ? steps.map((step) => ({ rows: step.rows ?? spec.rows ?? [] })) : [{ rows }]}
        steps={steps.length ? s : undefined}
      />
      {steps.length > 0 && <Stepper s={s} caption={<InlineMd text={step.caption} />} />}
    </VizFrame>
  );
  return (
    <>
      {drawing(false)}
      {zoomable && (
        <dialog
          className="diagram-zoom"
          ref={dialog}
          aria-label="Expanded diagram"
          onClose={() => setZoomed(false)}
          onClick={(e) => {
            if (e.target === dialog.current) dialog.current?.close();
          }}
        >
          <div>
            <header>
              <strong>
                {spec.theme === 'vault' ? 'Map' : 'Board'} · {cols} × {rows.length}
              </strong>
              <button type="button" className="btn small" onClick={() => dialog.current?.close()}>
                Return to chat
              </button>
            </header>
            {zoomed && drawing(true)}
          </div>
        </dialog>
      )}
    </>
  );
}
