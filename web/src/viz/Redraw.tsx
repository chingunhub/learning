import { useEffect, useLayoutEffect, useRef, useState } from 'react';
import type { CSSProperties } from 'react';
import { Icon } from '../components/Icon';
import { Lab } from './Lab';
import { PIECE_COLORS } from './GridViz';
import '../styles/redraw.css';

const width = 6,
  height = 5,
  side = 30;
const start: (string | null)[] = ['......', '......', '....T.', 'J..TTT', 'JJJ.OO']
  .join('')
  .split('')
  .map((k) => PIECE_COLORS[k] ?? null);
const amber = PIECE_COLORS.I;
const extra = width + 2;
const change = (a: (string | null)[], index: number) =>
  a.map((v, i) => (i === index ? (v ? null : amber) : v));
const square = (i: number) => '[' + Math.floor(i / width) + '][' + (i % width) + ']';

function Surface({
  name,
  values,
  selected,
  drawn,
  busy,
  paint,
  hover,
  scan,
}: {
  name: 'Canvas' | 'Grid';
  values: (string | null)[];
  selected: number;
  drawn?: boolean;
  busy: boolean;
  paint: (index: number) => void;
  hover: (index: number) => void;
  scan: number;
}) {
  const [cursor, aim] = useState(extra);
  const canvas = useRef<HTMLCanvasElement>(null);
  useLayoutEffect(() => {
    const ctx = canvas.current?.getContext('2d');
    if (!ctx) return;
    ctx.setTransform(3, 0, 0, 3, 0, 0);
    ctx.fillStyle = '#111a31';
    ctx.fillRect(0, 0, width * side, height * side);
    values.forEach((color, i) => {
      ctx.fillStyle = color ?? '#202c48';
      ctx.fillRect((i % width) * side + 1, Math.floor(i / width) * side + 1, side - 2, side - 2);
    });
  }, [values]);
  return (
    <div className="redraw-pane">
      <div>
        <strong>{name}</strong> <span>{drawn ? 'Picture' : 'Data'}</span>
      </div>
      <div className="redraw-board" role="group" aria-label={name + ' cells'}>
        {drawn && (
          <canvas ref={canvas} width={width * side * 3} height={height * side * 3} aria-hidden="true" />
        )}
        {values.map((color, i) => {
          const label = name + ' ' + square(i) + ' · ' + (color ?? 'empty');
          return (
            <button
              key={i}
              type="button"
              title={label}
              aria-label={label}
              aria-pressed={!!color}
              className={(i === selected ? 'selected ' : '') + (drawn ? 'pixel' : 'datum')}
              style={{ '--paint': color ?? 'transparent' } as CSSProperties}
              tabIndex={i === cursor ? 0 : -1}
              disabled={busy}
              onFocus={() => {
                aim(i);
                hover(i);
              }}
              onPointerEnter={() => hover(i)}
              onKeyDown={(e) => {
                const r = Math.floor(i / width),
                  c = i % width;
                const to =
                  e.key === 'ArrowRight'
                    ? i + Number(c < width - 1)
                    : e.key === 'ArrowLeft'
                      ? i - Number(c > 0)
                      : e.key === 'ArrowUp'
                        ? i - width * Number(r > 0)
                        : e.key === 'ArrowDown'
                          ? i + width * Number(r < height - 1)
                          : null;
                if (to === null) return;
                e.preventDefault();
                e.currentTarget.parentElement?.querySelectorAll('button')[to]?.focus();
              }}
              onClick={() => paint(i)}
            >
              {!drawn && (color ? <span /> : '·')}
            </button>
          );
        })}
        {scan >= 0 && <i className="redraw-scan" style={{ top: (scan * 100) / height + '%' }} />}
      </div>
      <code>
        {drawn
          ? '(' + (selected % width) * side + ', ' + Math.floor(selected / width) * side + ')'
          : 'grid' + square(selected)}{' '}
        <b>{values[selected] ?? (drawn ? 'empty' : 'null')}</b>
      </code>
    </div>
  );
}

export function Redraw() {
  const [grid, write] = useState<(string | null)[]>(start);
  const [picture, paint] = useState(() => change(start, extra));
  const [selected, hover] = useState(extra);
  const [last, action] = useState<'open' | 'data' | 'pixel' | 'redraw' | 'step'>('open');
  const [row, scan] = useState(-1);
  const [running, run] = useState(false);
  const [changes, count] = useState(0);
  const before = grid.filter((color, i) => picture[i] !== color).length;
  const reset = () => {
    write(start);
    paint(change(start, extra));
    hover(extra);
    action('open');
    scan(-1);
    run(false);
    count(0);
  };
  function edit(where: 'data' | 'pixel', i: number) {
    scan(-1);
    action(where);
    hover(i);
    if (where === 'data') write(change(grid, i));
    else paint(change(picture, i));
  }
  function drawRow(r: number) {
    scan(r);
    paint((prev) => prev.map((v, i) => (Math.floor(i / width) === r ? grid[i] : v)));
  }
  function step() {
    const r = row < 0 || row === height - 1 ? 0 : row + 1;
    if (!r) count(before);
    drawRow(r);
    action(r === height - 1 ? 'redraw' : 'step');
  }
  // Playing and manual stepping both copy exactly one row at a time.
  useEffect(() => {
    if (!running) return;
    const t = setTimeout(() => {
      if (row >= height - 1) {
        run(false);
        action('redraw');
        return;
      }
      drawRow(row + 1);
    }, 155);
    return () => clearTimeout(t);
  }, [running, row, grid]);
  const different =
    before === 1 ? 'One square differs.' : before > 1 ? before + ' squares differ.' : 'The two sides agree.';
  const result =
    running || last === 'step'
      ? 'Reading grid[' + row + '] and painting the same row on the canvas. ' + different
      : last === 'open'
        ? 'The orange square lives only in the picture. Predict what happens to it when you press Redraw.'
        : last === 'data'
          ? 'You changed the data. The canvas stayed as it was. ' + different
          : last === 'pixel'
            ? 'You changed the picture. The grid stayed the same. ' + different
            : changes
              ? 'The grid decided every colour. ' +
                changes +
                (changes === 1 ? ' square changed.' : ' squares changed.') +
                ' Change the grid, then redraw again.'
              : 'Reading the same grid again gives you the same picture. Paint directly on the canvas and try again.';
  return (
    <Lab title="What survives a redraw?" reset={reset} result={result}>
      <div
        className="redraw-pair"
        onPointerLeave={() => {
          if (last === 'open') hover(extra);
        }}
      >
        <Surface
          name="Grid"
          values={grid}
          selected={selected}
          paint={(i) => edit('data', i)}
          scan={running || last === 'step' ? row : -1}
          hover={hover}
          busy={running}
        />
        <div className="redraw-transfer" aria-hidden="true">
          <Icon name="right" size={22} />
        </div>
        <Surface
          name="Canvas"
          drawn
          values={picture}
          selected={selected}
          paint={(i) => edit('pixel', i)}
          scan={running || last === 'step' ? row : -1}
          hover={hover}
          busy={running}
        />
      </div>
      <div className="redraw-actions">
        <small>Click a square on either side to change it.</small>
        <button className="btn small" type="button" onClick={step} disabled={running}>
          <Icon name="step" size={14} />
          One row
        </button>
        <button
          className="btn small primary"
          type="button"
          disabled={running}
          onClick={(e) => {
            count(before);
            if (
              e.currentTarget.ownerDocument.defaultView?.matchMedia('(prefers-reduced-motion: reduce)')
                .matches
            ) {
              paint(grid.slice());
              scan(height - 1);
              action('redraw');
            } else {
              drawRow(0);
              run(true);
            }
          }}
        >
          <Icon name="refresh" size={14} />
          Redraw
        </button>
      </div>
    </Lab>
  );
}
