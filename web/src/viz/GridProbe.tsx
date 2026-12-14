import { type CSSProperties, type KeyboardEvent } from 'react';
import type { StepperState } from './Stepper';
import type { GridSpec } from './GridViz';
import { Icon } from '../components/Icon';
import '../styles/probe.css';

export type Point = { r: number; c: number };
export type Frame = { title?: string; rows: string[] };
export const dimensions = (rows: string[]) => ({
  cols: Math.max(1, ...rows.map((r) => r.length)),
  height: rows.length,
});
export function readTile(rows: string[], r: number, c: number) {
  return r >= 0 && r < rows.length && c >= 0 && c < dimensions(rows).cols ? (rows[r]?.[c] ?? '.') : undefined;
}

/** Per-diagram inspector. Coordinates always refer to the drawn matrix, so
 * a wall, a queue, or a small piece needn't use the main well's dimensions. */
export function GridProbe({
  frames,
  point,
  pick,
  steps,
  unit,
  theme,
  palette,
  expand,
}: {
  frames: Frame[];
  point?: Point;
  pick: (p?: Point) => void;
  steps?: StepperState;
  expand?: () => void;
  unit?: number;
  theme?: GridSpec['theme'];
  palette: Record<string, string>;
}) {
  const tall = Math.max(1, ...frames.map((f) => f.rows.length));
  const wide = Math.max(1, ...frames.map((f) => dimensions(f.rows).cols));
  const { r, c } = point ?? { r: 0, c: 0 };
  const at = (e: KeyboardEvent) => {
    if (e.metaKey || e.ctrlKey || e.altKey || e.shiftKey) return;
    const motions: Record<string, number[]> = {
      ArrowLeft: [0, -1],
      ArrowRight: [0, 1],
      ArrowUp: [-1, 0],
      ArrowDown: [1, 0],
    };
    if (e.key === 'Escape' && point) {
      e.preventDefault();
      e.stopPropagation();
      pick();
      return;
    }
    const delta = motions[e.key];
    if (!delta) return;
    e.preventDefault();
    e.stopPropagation();
    const [y, x] = delta;
    const nr = Math.max(0, Math.min(tall - 1, r + y)),
      nc = Math.max(0, Math.min(wide - 1, c + x));
    if (frames.some((f) => readTile(f.rows, nr, nc) !== undefined)) pick({ r: nr, c: nc });
  };
  const name = (tile: string | undefined) =>
    tile === undefined
      ? 'Outside'
      : tile === '.'
        ? 'Empty'
        : tile === '#' && theme !== 'vault'
          ? 'Grey'
          : tile === 'X'
            ? 'Overlap'
            : tile;
  const sequence = frames.map((f) => readTile(f.rows, r, c));
  const relative = (i: number) => (steps ? 'Step ' + (i + 1) : frames[i].title || 'Board ' + (i + 1));
  const px = unit ? 'x ' + c * unit + ' · y ' + r * unit + ' px' : '';
  const address = 'Row ' + r + ' · col ' + c;
  const reading = point
    ? [address, px, ...sequence.map((v, i) => relative(i) + ' ' + name(v))].filter(Boolean).join(' · ')
    : '';
  const same = sequence.every((v) => v === sequence[0]);
  const shown = steps ? steps.step : 0;
  const colors = (tile: string | undefined) =>
    ({ '--probe-ink': (tile && palette[tile]) || 'var(--bg-sunk)' }) as CSSProperties;
  return (
    <div className="cell-probe" data-probe={reading}>
      <button
        type="button"
        className="probe-toggle"
        aria-pressed={!!point}
        onClick={() => pick(point ? undefined : { r: 0, c: 0 })}
        onKeyDown={at}
        title={
          point
            ? 'Use arrows to move. Escape closes the cell inspector.'
            : 'Pick any square or start at the top left'
        }
      >
        {point ? (
          <>
            <b>{address}</b>
            <Icon name="close" size={13} />
          </>
        ) : (
          'Inspect a cell'
        )}
      </button>
      {expand && (
        <button className="probe-toggle" type="button" onClick={expand} aria-label="Expand diagram">
          <Icon name="expand" size={13} />
          Expand
        </button>
      )}
      {!!point && (
        <>
          <span className="probe-location" role="status">
            {px && <span>{px}</span>}
            {(steps || same || frames.length === 1) && (
              <span>
                <i style={colors(sequence[shown])} />
                {name(sequence[shown])}
              </span>
            )}
          </span>
          {!same && (
            <div
              className="probe-history"
              role="group"
              aria-label={steps ? 'Follow cell through steps' : 'Same address on each board'}
            >
              {sequence.map((tile, i) =>
                steps ? (
                  <button
                    type="button"
                    key={i}
                    aria-pressed={steps.step === i}
                    onClick={() => steps.set(i)}
                    title={relative(i) + ' · ' + name(tile)}
                    aria-label={relative(i) + ' · ' + name(tile)}
                  >
                    <span>{i + 1}</span>
                    <i style={colors(tile)} />
                    <b>{tile === undefined ? '–' : tile === '.' ? '·' : tile}</b>
                  </button>
                ) : (
                  <span key={i}>
                    <span>{relative(i)}</span>
                    <i style={colors(tile)} />
                    {name(tile)}
                  </span>
                ),
              )}
            </div>
          )}
          {same && sequence.length > 1 && (
            <span className="probe-still">{steps ? 'Same in every step' : 'Same on each board'}</span>
          )}
        </>
      )}
    </div>
  );
}

/** Hand-built marks stay visible. A selected square gets a white inner
 * outline and a dark outer edge that read against any course palette. */
export function ProbeLayer({
  rows,
  point,
  pick,
  size,
  pad,
}: {
  rows: string[];
  point?: Point;
  pick: (p: Point) => void;
  size: number;
  pad: number;
}) {
  const { cols, height } = dimensions(rows);
  if (!height) return null;
  const selected = point && readTile(rows, point.r, point.c) !== undefined;
  const x = point ? point.c * size : 0,
    y = point ? point.r * size : 0;
  return (
    <g className="probe-layer">
      {selected && (
        <g pointerEvents="none">
          <path
            d={`M0 ${y + size / 2}h${cols * size} M${x + size / 2} 0v${height * size}`}
            stroke="#fff"
            strokeOpacity=".09"
            strokeWidth={size - 2}
          />
          {pad > 0 && (
            <path d={`M${x + size / 2} -3v-3 M-3 ${y + size / 2}h-3`} stroke="var(--forge)" strokeWidth="2" />
          )}
          {['#101629', '#fff'].map((color, i) => (
            <rect
              key={i}
              x={x + 3}
              y={y + 3}
              width={size - 6}
              height={size - 6}
              rx={2}
              fill="none"
              stroke={color}
              strokeWidth={i ? 2 : 4}
            />
          ))}
        </g>
      )}
      <rect
        fill="transparent"
        width={cols * size}
        height={height * size}
        style={{ cursor: 'crosshair' }}
        onClick={(e) => {
          const projection = e.currentTarget.getScreenCTM();
          if (!projection) return;
          const local = new DOMPoint(e.clientX, e.clientY).matrixTransform(projection.inverse());
          pick({
            r: Math.min(height - 1, Math.max(0, Math.floor(local.y / size))),
            c: Math.min(cols - 1, Math.max(0, Math.floor(local.x / size))),
          });
        }}
      />
    </g>
  );
}
